-- UNIVER25 — funções que alteram dados (Fase 2, etapa 1)
-- Cada função confere quem chama (auth.uid()), a permissão e os limites, e
-- faz a mudança de uma vez. Erros voltam como mensagens curtas
-- (ex.: 'group-limit'), que o app traduz.
-- Espelham as regras de src/domain/group-rules.ts e profile-rules.ts.

-- ---------------------------------------------------------------------------
-- Apoio
-- ---------------------------------------------------------------------------

create or replace function private.fail(code text)
returns void
language plpgsql
set search_path = ''
as $$ begin raise exception '%', code using errcode = 'P0001'; end; $$;

create or replace function private.require_user()
returns uuid
language plpgsql
stable
set search_path = ''
as $$
declare u uuid := auth.uid();
begin
  if u is null then perform private.fail('not-authenticated'); end if;
  if not exists (select 1 from public.profiles p where p.id = u and p.removed_at is null) then
    perform private.fail('not-authenticated');
  end if;
  return u;
end;
$$;

-- Sexta mais próxima: sexta mantém; sábado, domingo e segunda voltam;
-- terça, quarta e quinta avançam. Nunca antes da mínima.
create or replace function private.adjust_start_date(chosen date)
returns date
language sql
immutable
set search_path = ''
as $$
  select greatest(
    chosen + (array[-2, -3, 3, 2, 1, 0, -1])[extract(dow from chosen)::int + 1],
    (public.app_limits() ->> 'minGroupStartDate')::date
  )
$$;

-- Primeira sexta (Brasília) que começa depois do instante.
create or replace function private.next_full_week_start(t timestamptz)
returns date
language sql
stable
set search_path = ''
as $$
  select d + (case when (5 - extract(dow from d)::int + 7) % 7 = 0 then 7 else (5 - extract(dow from d)::int + 7) % 7 end)
  from (select (t at time zone 'America/Sao_Paulo')::date as d) x
$$;

create or replace function private.strip_accents(s text)
returns text
language sql
immutable
set search_path = ''
as $$
  select translate(s,
    'áàâãäåÁÀÂÃÄÅéèêëÉÈÊËíìîïÍÌÎÏóòôõöÓÒÔÕÖúùûüÚÙÛÜçÇñÑýÿÝ',
    'aaaaaaAAAAAAeeeeEEEEiiiiIIIIoooooOOOOOuuuuUUUUcCnNyyY')
$$;

create or replace function private.slugify(name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(nullif(left(btrim(regexp_replace(lower(private.strip_accents(name)), '[^a-z0-9]+', '-', 'g'), '-'), 40), ''), 'grupo')
$$;

create or replace function private.unique_slug(name text)
returns text
language plpgsql
set search_path = ''
as $$
declare
  base text := private.slugify(name);
  candidate text := base;
  n int := 2;
begin
  while exists (select 1 from public.groups g where g.slug = candidate) loop
    candidate := base || '-' || n;
    n := n + 1;
  end loop;
  return candidate;
end;
$$;

create or replace function private.new_invite_code(name text)
returns text
language plpgsql
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  prefix text := left(upper(replace(private.slugify(name), '-', '')) || 'GRUP', 4);
  v_code text;
begin
  loop
    v_code := prefix || '-' || (
      select string_agg(substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1), '')
      from generate_series(1, 4)
    );
    exit when not exists (select 1 from public.group_invites i where i.code = v_code);
  end loop;
  return v_code;
end;
$$;

-- @ livre a partir de um texto (começo do e-mail no cadastro).
create or replace function private.unique_handle(source text)
returns text
language plpgsql
set search_path = ''
as $$
declare
  max_len int := private.limit_int('handleMax');
  base text := left(regexp_replace(lower(private.strip_accents(coalesce(source, ''))), '[^a-z0-9._]', '', 'g'), max_len - 4);
  candidate text;
  n int := 2;
begin
  if base = '' then base := 'ouvinte'; end if;
  base := rpad(base, private.limit_int('handleMin'), '0');
  candidate := base;
  while exists (select 1 from public.profiles p where p.handle = candidate) loop
    candidate := base || n;
    n := n + 1;
  end loop;
  return candidate;
end;
$$;

create or replace function private.active_group_count(u uuid)
returns int
language sql
stable
set search_path = ''
as $$ select count(*)::int from public.group_members m where m.user_id = u and m.left_at is null $$;

create or replace function private.active_member_count(g uuid)
returns int
language sql
stable
set search_path = ''
as $$ select count(*)::int from public.group_members m where m.group_id = g and m.left_at is null $$;

-- Motivo que impede a entrada, na ordem em que deve ser explicado (group-rules.ts › joinBlock).
create or replace function private.join_block(g public.groups, u uuid)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when exists (select 1 from public.group_members m where m.group_id = g.id and m.user_id = u and m.left_at is null) then 'already-member'
    when private.active_group_count(u) >= private.limit_int('maxGroupsPerUser') then 'group-limit'
    when not g.entries_open then 'entries-closed'
    when private.active_member_count(g.id) >= private.limit_int('maxMembersPerGroup') then 'group-full'
    else null
  end
$$;

-- Grupo em que quem chama é o administrador ativo (trava a linha do grupo).
create or replace function private.admin_group(g uuid)
returns public.groups
language plpgsql
set search_path = ''
as $$
declare
  grp public.groups;
begin
  select * into grp from public.groups where id = g for update;
  if grp.id is null or not private.is_group_admin(g) then perform private.fail('not-allowed'); end if;
  return grp;
end;
$$;

-- ---------------------------------------------------------------------------
-- Cadastro e conta
-- ---------------------------------------------------------------------------

-- Cria o perfil quando a conta nasce. O cadastro manda age_confirmed = true
-- (caixa "Tenho 13 anos ou mais"); sem isso, a conta não é criada.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  local_part text := split_part(coalesce(new.email, ''), '@', 1);
  first_name text := nullif(split_part(regexp_replace(local_part, '[._+-]', ' ', 'g'), ' ', 1), '');
  display text;
begin
  if coalesce(meta ->> 'age_confirmed', '') <> 'true' then
    perform private.fail('age-not-confirmed');
  end if;
  display := left(coalesce(nullif(btrim(meta ->> 'display_name'), ''), initcap(coalesce(first_name, 'Ouvinte'))), private.limit_int('displayNameMax'));
  insert into public.profiles (id, handle, display_name) values (new.id, private.unique_handle(local_part), display);
  insert into public.profile_details (user_id, member_since, age_confirmed_at) values (new.id, now(), now());
  insert into public.user_preferences (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- Apaga os dados pessoais e deixa "Usuário removido" nas semanas fechadas.
create or replace function private.remove_account(u uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Grupos em que a pessoa é a única participante vão junto.
  delete from public.groups g
  where exists (select 1 from public.group_members m where m.group_id = g.id and m.user_id = u and m.left_at is null)
    and private.active_member_count(g.id) = 1;
  update public.group_members set role = 'member', left_at = now(), left_reason = 'account-deleted'
  where user_id = u and left_at is null;
  delete from public.friendships where u in (requester_id, addressee_id);
  delete from public.user_weekly_rankings where user_id = u;
  delete from public.lastfm_connections where user_id = u;
  delete from private.lastfm_sessions where user_id = u;
  delete from public.sync_state where user_id = u;
  delete from public.sync_error_details where user_id = u;
  delete from private.sync_jobs where user_id = u;
  delete from public.user_preferences where user_id = u;
  delete from public.profile_details where user_id = u;
  update public.profiles
  set handle = null, display_name = 'Usuário removido', avatar_url = null, avatar_color = '#5c5c66', removed_at = now()
  where id = u and removed_at is null;
end;
$$;

create or replace function private.handle_deleted_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.profiles p where p.id = old.id and p.removed_at is null) then
    -- Quem administra um grupo com outros membros perderia o grupo sem administrador.
    if exists (
      select 1 from public.group_members m
      where m.user_id = old.id and m.left_at is null and m.role = 'admin' and private.active_member_count(m.group_id) > 1
    ) then
      perform private.fail('admin-must-transfer');
    end if;
    perform private.remove_account(old.id);
  end if;
  return old;
end;
$$;

create trigger on_auth_user_deleted before delete on auth.users
  for each row execute function private.handle_deleted_user();

-- "Apagar perfil": a pessoa digita EXCLUIR. Depois o servidor apaga a conta de login.
create or replace function public.delete_account(p_confirm text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare u uuid := private.require_user();
begin
  if upper(btrim(coalesce(p_confirm, ''))) <> 'EXCLUIR' then perform private.fail('confirmation'); end if;
  if exists (
    select 1 from public.group_members m
    where m.user_id = u and m.left_at is null and m.role = 'admin' and private.active_member_count(m.group_id) > 1
  ) then
    perform private.fail('admin-must-transfer');
  end if;
  perform private.remove_account(u);
end;
$$;

create or replace function public.update_profile(p_display_name text, p_handle text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_user();
  h text := lower(regexp_replace(btrim(coalesce(p_handle, '')), '^@+', ''));
  n text := btrim(coalesce(p_display_name, ''));
begin
  if char_length(n) not between 1 and private.limit_int('displayNameMax') then perform private.fail('invalid-display-name'); end if;
  if not private.is_valid_handle(h) then perform private.fail('invalid-handle'); end if;
  if exists (select 1 from public.profiles p where p.handle = h and p.id <> u) then perform private.fail('handle-taken'); end if;
  update public.profiles set display_name = n, handle = h where id = u;
end;
$$;

-- Prévia pública pelo @ exato (também sem login). Não dá para listar contas.
create or replace function public.get_profile_preview(p_handle text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('id', p.id, 'handle', p.handle, 'displayName', p.display_name,
                            'avatarColor', p.avatar_color, 'avatarUrl', p.avatar_url)
  from public.profiles p
  where p.removed_at is null and p.handle = lower(regexp_replace(btrim(coalesce(p_handle, '')), '^@+', ''))
$$;

create or replace function public.set_primary_group(p_group uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare u uuid := private.require_user();
begin
  if not private.is_group_member(p_group) then perform private.fail('not-member'); end if;
  update public.user_preferences set primary_group_id = p_group where user_id = u;
end;
$$;

-- ---------------------------------------------------------------------------
-- Amizade (pedido + aceite)
-- ---------------------------------------------------------------------------

-- Se a outra pessoa já tinha pedido, vira amizade.
create or replace function public.send_friend_request(p_to uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_user();
  f public.friendships;
begin
  if p_to = u or not exists (select 1 from public.profiles p where p.id = p_to and p.removed_at is null) then
    perform private.fail('invalid');
  end if;
  select * into f from public.friendships x
  where least(x.requester_id, x.addressee_id) = least(u, p_to) and greatest(x.requester_id, x.addressee_id) = greatest(u, p_to)
  for update;
  if f.id is null then
    insert into public.friendships (requester_id, addressee_id) values (u, p_to);
  elsif f.status = 'pending' and f.requester_id = p_to then
    update public.friendships set status = 'accepted', accepted_at = now() where id = f.id;
  end if;
end;
$$;

create or replace function public.accept_friend_request(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare u uuid := private.require_user();
begin
  update public.friendships set status = 'accepted', accepted_at = now()
  where id = p_id and status = 'pending' and addressee_id = u;
  if not found then perform private.fail('invalid'); end if;
end;
$$;

-- Recusar (quem recebeu) ou cancelar (quem enviou).
create or replace function public.remove_friend_request(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare u uuid := private.require_user();
begin
  delete from public.friendships where id = p_id and status = 'pending' and u in (requester_id, addressee_id);
  if not found then perform private.fail('invalid'); end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Grupos e ciclo de vida
-- ---------------------------------------------------------------------------

-- O grupo nasce em rascunho, com o criador como administrador.
create or replace function public.create_group(p_name text, p_tagline text, p_start_date date, p_chart_size int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_user();
  g public.groups;
begin
  -- Trava a pessoa: duas criações ao mesmo tempo não passam do limite.
  perform 1 from public.profiles where id = u for update;
  if private.active_group_count(u) >= private.limit_int('maxGroupsPerUser') then perform private.fail('group-limit'); end if;
  if p_start_date is null then perform private.fail('invalid'); end if;
  insert into public.groups (slug, name, tagline, chart_size, start_date, created_by)
  values (private.unique_slug(p_name), btrim(p_name), nullif(btrim(coalesce(p_tagline, '')), ''), p_chart_size,
          private.adjust_start_date(p_start_date), u)
  returning * into g;
  insert into public.group_invites (group_id, code) values (g.id, private.new_invite_code(p_name));
  insert into public.group_members (group_id, user_id, role) values (g.id, u, 'admin');
  update public.user_preferences set primary_group_id = g.id where user_id = u;
  return jsonb_build_object('id', g.id, 'slug', g.slug);
end;
$$;

-- Prévia para quem tem o código: sem membros e sem chart.
create or replace function public.preview_invite(p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_user();
  g public.groups;
begin
  select gr.* into g from public.groups gr join public.group_invites i on i.group_id = gr.id
  where i.code = upper(btrim(coalesce(p_code, '')));
  if g.id is null then return null; end if;
  return jsonb_build_object(
    'id', g.id, 'name', g.name, 'tagline', g.tagline, 'status', g.status, 'startDate', g.start_date,
    'chartSize', g.chart_size, 'entriesOpen', g.entries_open, 'memberCount', private.active_member_count(g.id),
    'block', private.join_block(g, u),
    -- O endereço do grupo só para quem já está nele.
    'slug', case when private.is_group_member(g.id) then g.slug end
  );
end;
$$;

create or replace function public.join_group(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_user();
  g public.groups;
  block text;
  counts_from date;
begin
  perform 1 from public.profiles where id = u for update;
  select gr.* into g from public.groups gr join public.group_invites i on i.group_id = gr.id
  where i.code = upper(btrim(coalesce(p_code, '')))
  for update of gr;
  if g.id is null then perform private.fail('invalid-invite'); end if;
  block := private.join_block(g, u);
  if block is not null then perform private.fail(block); end if;
  -- Depois do início, conta a partir da próxima semana inteira.
  if g.status = 'started' then counts_from := private.next_full_week_start(now()); end if;
  insert into public.group_members (group_id, user_id, role, counts_from_week) values (g.id, u, 'member', counts_from);
  update public.groups set last_activity_at = now() where id = g.id;
  update public.user_preferences set primary_group_id = coalesce(primary_group_id, g.id) where user_id = u;
  return jsonb_build_object('id', g.id, 'slug', g.slug, 'countsFromWeek', counts_from);
end;
$$;

-- "Iniciar grupo": só o administrador, só no rascunho. Congela as semanas fechadas.
create or replace function public.start_group(p_group uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare g public.groups;
begin
  perform private.require_user();
  g := private.admin_group(p_group);
  if g.status <> 'draft' then perform private.fail('not-allowed'); end if;
  update public.groups set status = 'started', started_at = now(), last_activity_at = now() where id = p_group;
  update public.group_week_charts set frozen = true where group_id = p_group and status = 'closed';
end;
$$;

create or replace function public.update_group_info(p_group uuid, p_name text, p_tagline text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_user();
  perform private.admin_group(p_group);
  if char_length(btrim(coalesce(p_name, ''))) not between 1 and private.limit_int('groupNameMax') then
    perform private.fail('invalid');
  end if;
  if char_length(coalesce(p_tagline, '')) > private.limit_int('groupTaglineMax') then perform private.fail('invalid'); end if;
  update public.groups set name = btrim(p_name), tagline = nullif(btrim(coalesce(p_tagline, '')), ''), last_activity_at = now()
  where id = p_group;
end;
$$;

create or replace function public.set_entries_open(p_group uuid, p_open boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_user();
  perform private.admin_group(p_group);
  update public.groups set entries_open = coalesce(p_open, false), last_activity_at = now() where id = p_group;
end;
$$;

create or replace function public.transfer_admin(p_group uuid, p_to uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare u uuid := private.require_user();
begin
  perform private.admin_group(p_group);
  if p_to = u or not exists (
    select 1 from public.group_members m where m.group_id = p_group and m.user_id = p_to and m.left_at is null
  ) then
    perform private.fail('invalid');
  end if;
  update public.group_members set role = 'member' where group_id = p_group and user_id = u and left_at is null;
  update public.group_members set role = 'admin' where group_id = p_group and user_id = p_to and left_at is null;
  update public.groups set last_activity_at = now() where id = p_group;
end;
$$;

-- Membro sai. O administrador passa a administração antes (ou exclui o grupo).
create or replace function public.leave_group(p_group uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_user();
  m public.group_members;
begin
  perform 1 from public.groups where id = p_group for update;
  select * into m from public.group_members where group_id = p_group and user_id = u and left_at is null;
  if m.id is null then perform private.fail('not-member'); end if;
  if m.role = 'admin' then perform private.fail('admin-must-transfer'); end if;
  update public.group_members set left_at = now(), left_reason = 'left' where id = m.id;
  update public.groups set last_activity_at = now() where id = p_group;
  update public.user_preferences set primary_group_id = null where user_id = u and primary_group_id = p_group;
end;
$$;

-- Funciona como uma saída: as semanas fechadas ficam e a pessoa pode voltar com um convite.
create or replace function public.remove_member(p_group uuid, p_member uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare u uuid := private.require_user();
begin
  perform private.admin_group(p_group);
  if p_member = u then perform private.fail('invalid'); end if;
  update public.group_members set left_at = now(), left_reason = 'removed'
  where group_id = p_group and user_id = p_member and left_at is null;
  if not found then perform private.fail('invalid'); end if;
  update public.groups set last_activity_at = now() where id = p_group;
  update public.user_preferences set primary_group_id = null where user_id = p_member and primary_group_id = p_group;
end;
$$;

-- Confirmação forte: o nome do grupo. O aviso aos membros vem com as notificações (Fase 3).
create or replace function public.delete_group(p_group uuid, p_typed_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare g public.groups;
begin
  perform private.require_user();
  g := private.admin_group(p_group);
  if btrim(coalesce(p_typed_name, '')) <> btrim(g.name) then perform private.fail('name-mismatch'); end if;
  delete from public.groups where id = p_group;
end;
$$;

-- Para a tela de Grupo diferenciar "grupo privado" de "grupo inexistente".
create or replace function public.group_access(p_slug text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when g.id is null then 'missing'
    when private.is_group_member(g.id) then 'member'
    else 'private'
  end
  from (select 1) one left join public.groups g on g.slug = p_slug
$$;

-- ---------------------------------------------------------------------------
-- Quem pode chamar
-- ---------------------------------------------------------------------------

revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
-- As políticas de leitura usam só estas.
grant execute on function
  private.is_group_member(uuid),
  private.is_group_admin(uuid),
  private.are_friends(uuid),
  private.shares_active_group(uuid),
  private.can_see_full_profile(uuid),
  private.can_see_profile_row(uuid),
  private.limit_int(text),
  private.is_valid_handle(text)
to anon, authenticated;

grant execute on function public.app_limits() to anon, authenticated;
grant execute on function public.get_profile_preview(text) to anon, authenticated;
grant execute on function
  public.delete_account(text),
  public.update_profile(text, text),
  public.set_primary_group(uuid),
  public.send_friend_request(uuid),
  public.accept_friend_request(uuid),
  public.remove_friend_request(uuid),
  public.create_group(text, text, date, int),
  public.preview_invite(text),
  public.join_group(text),
  public.start_group(uuid),
  public.update_group_info(uuid, text, text),
  public.set_entries_open(uuid, boolean),
  public.transfer_admin(uuid, uuid),
  public.leave_group(uuid),
  public.remove_member(uuid, uuid),
  public.delete_group(uuid, text),
  public.group_access(text)
to authenticated;

-- Funções criadas no futuro também começam fechadas.
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

alter default privileges in schema private revoke execute on functions from public;
