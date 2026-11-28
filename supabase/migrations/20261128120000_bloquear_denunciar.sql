-- UNIVER25 — Fase 3, fatia 1: desfazer amizade, bloquear e denunciar
-- Regras: docs/regras-do-univer25.md › Amizade e perfil e Social da Fase 3.
--
-- Bloqueio: corta o contato social (amizade, pedidos e, nas próximas fatias,
-- convites, comentários e posts). NÃO esconde os dados de quem divide um grupo:
-- o chart do grupo continua igual, e por isso os rankings seguem legíveis pelo
-- grupo em comum (a tela é que mostra só a prévia do perfil). Silencioso.

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------

create table public.user_blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index user_blocks_blocked on public.user_blocks (blocked_id);

-- Motivos: os mesmos de src/data/report-reasons.ts (um teste confere).
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_kind text not null check (target_kind in ('user', 'comment', 'post')),
  target_user_id uuid not null references public.profiles (id) on delete cascade,
  target_id uuid,
  reason text not null check (reason in ('spam', 'offensive', 'impersonation', 'inappropriate', 'other')),
  details text check (char_length(details) <= 500),
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now()
);
create index reports_reporter_day on public.reports (reporter_id, created_at);

alter table public.user_blocks enable row level security;
alter table public.reports enable row level security;

-- Quem bloqueou vê os próprios bloqueios (lista "Bloqueados" vem pela função abaixo).
grant select on public.user_blocks to authenticated;
create policy "quem bloqueou" on public.user_blocks
  for select to authenticated using (blocker_id = auth.uid());
-- public.reports: sem permissão nem política para o navegador; só o painel do Supabase lê.

-- ---------------------------------------------------------------------------
-- Apoio
-- ---------------------------------------------------------------------------

-- Bloqueio em qualquer direção entre quem está logado e target.
create or replace function private.is_blocked_between(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = auth.uid() and b.blocked_id = target)
       or (b.blocker_id = target and b.blocked_id = auth.uid())
  )
$$;

-- ---------------------------------------------------------------------------
-- Amizade
-- ---------------------------------------------------------------------------

-- Pedido: recusado com bloqueio em qualquer direção (mesmo erro genérico).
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
  if p_to = u or not exists (select 1 from public.profiles p where p.id = p_to and p.removed_at is null)
     or private.is_blocked_between(p_to) then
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

-- Desfazer amizade: qualquer um dos dois; o outro não é avisado.
create or replace function public.unfriend(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare u uuid := private.require_user();
begin
  delete from public.friendships
  where status = 'accepted'
    and ((requester_id = u and addressee_id = p_user) or (requester_id = p_user and addressee_id = u));
  if not found then perform private.fail('invalid'); end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Bloquear
-- ---------------------------------------------------------------------------

create or replace function public.block_user(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare u uuid := private.require_user();
begin
  if p_user = u or not exists (select 1 from public.profiles p where p.id = p_user and p.removed_at is null) then
    perform private.fail('invalid');
  end if;
  insert into public.user_blocks (blocker_id, blocked_id) values (u, p_user) on conflict do nothing;
  delete from public.friendships
  where (requester_id = u and addressee_id = p_user) or (requester_id = p_user and addressee_id = u);
end;
$$;

create or replace function public.unblock_user(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare u uuid := private.require_user();
begin
  delete from public.user_blocks where blocker_id = u and blocked_id = p_user;
end;
$$;

-- Bloqueios da pessoa logada: quem ela bloqueou (com nome, @ e avatar, para a
-- lista "Bloqueados", mesmo sem grupo em comum) e quem a bloqueou (só o id,
-- para a tela não oferecer pedido nem mostrar o perfil completo).
create or replace function public.my_blocks()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'blocked', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'handle', p.handle, 'displayName', p.display_name,
        'avatarColor', p.avatar_color, 'avatarUrl', p.avatar_url, 'since', b.created_at
      ) order by b.created_at desc)
      from public.user_blocks b join public.profiles p on p.id = b.blocked_id
      where b.blocker_id = auth.uid() and p.removed_at is null
    ), '[]'::jsonb),
    'blockedBy', coalesce((
      select jsonb_agg(b.blocker_id) from public.user_blocks b where b.blocked_id = auth.uid()
    ), '[]'::jsonb)
  )
$$;

-- ---------------------------------------------------------------------------
-- Denunciar
-- ---------------------------------------------------------------------------

-- Nesta fatia só pessoas; comentários e posts entram com as fatias deles.
create or replace function public.report_user(p_user uuid, p_reason text, p_details text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_user();
  d text := nullif(btrim(coalesce(p_details, '')), '');
begin
  if p_user = u or not exists (select 1 from public.profiles p where p.id = p_user) then
    perform private.fail('invalid');
  end if;
  if p_reason is null or p_reason not in ('spam', 'offensive', 'impersonation', 'inappropriate', 'other') then
    perform private.fail('invalid-reason');
  end if;
  if char_length(d) > 500 then perform private.fail('too-long'); end if;
  if (select count(*) from public.reports r where r.reporter_id = u and r.created_at > now() - interval '1 day')
     >= private.limit_int('reportsPerDay') then
    perform private.fail('too-many');
  end if;
  insert into public.reports (reporter_id, target_kind, target_user_id, reason, details)
  values (u, 'user', p_user, p_reason, d);
end;
$$;

-- ---------------------------------------------------------------------------
-- Limites (mesmos valores de src/domain/constants.ts)
-- ---------------------------------------------------------------------------

create or replace function public.app_limits()
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'maxMembersPerGroup', 20,
    'maxGroupsPerUser', 5,
    'individualRankingSize', 25,
    'chartSizes', jsonb_build_array(10, 15, 25),
    'minGroupStartDate', '2025-01-03',
    'displayNameMax', 40,
    'handleMin', 3,
    'handleMax', 20,
    'groupNameMax', 80,
    'groupTaglineMax', 80,
    'syncRetryMinMinutes', 5,
    'reportsPerDay', 10,
    'reportDetailsMax', 500
  )
$$;

-- ---------------------------------------------------------------------------
-- Conta apagada: bloqueios e denúncias feitas pela pessoa saem junto
-- ---------------------------------------------------------------------------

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
  delete from public.user_blocks where u in (blocker_id, blocked_id);
  delete from public.reports where reporter_id = u;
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

-- ---------------------------------------------------------------------------
-- Quem pode chamar
-- ---------------------------------------------------------------------------

revoke execute on function
  private.is_blocked_between(uuid),
  public.unfriend(uuid),
  public.block_user(uuid),
  public.unblock_user(uuid),
  public.my_blocks(),
  public.report_user(uuid, text, text)
from public, anon;
grant execute on function
  public.unfriend(uuid),
  public.block_user(uuid),
  public.unblock_user(uuid),
  public.my_blocks(),
  public.report_user(uuid, text, text)
to authenticated;
