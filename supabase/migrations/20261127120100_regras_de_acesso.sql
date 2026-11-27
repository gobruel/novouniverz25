-- UNIVER25 — regras de acesso (Fase 2, etapa 1)
-- Tabela "quem pode ver o quê": docs/regras-do-univer25.md › Privacidade e exclusão.
--
-- O navegador só LÊ, e só o que estas políticas deixam. Ninguém grava direto
-- nas tabelas: as alterações passam pelas funções de 20261127120200_funcoes.sql.
-- Rankings, charts, itens e sincronização só o servidor grava (chave de serviço).

-- ---------------------------------------------------------------------------
-- Funções de apoio (schema private: não aparecem na API)
-- ---------------------------------------------------------------------------

grant usage on schema private to anon, authenticated;

create or replace function private.is_group_member(g uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.group_members m
    where m.group_id = g and m.user_id = auth.uid() and m.left_at is null
  )
$$;

create or replace function private.is_group_admin(g uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.group_members m
    where m.group_id = g and m.user_id = auth.uid() and m.left_at is null and m.role = 'admin'
  )
$$;

create or replace function private.are_friends(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester_id = auth.uid() and f.addressee_id = target)
        or (f.addressee_id = auth.uid() and f.requester_id = target))
  )
$$;

create or replace function private.shares_active_group(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.group_members a
    join public.group_members b on b.group_id = a.group_id
    where a.user_id = auth.uid() and a.left_at is null
      and b.user_id = target and b.left_at is null
  )
$$;

-- Perfil completo: o dono, amigos e quem divide um grupo ativo.
create or replace function private.can_see_full_profile(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and (
    target = auth.uid() or private.are_friends(target) or private.shares_active_group(target)
  )
$$;

-- Nome e avatar de quem aparece para mim: perfil completo, pedido de amizade
-- em qualquer direção, ou quem está ou esteve num grupo de que participo
-- (aparece nas semanas antigas). Não dá para listar todas as contas:
-- a busca é pelo @ exato (public.get_profile_preview).
create or replace function private.can_see_profile_row(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and (
    private.can_see_full_profile(target)
    or exists (
      select 1 from public.friendships f
      where (f.requester_id = auth.uid() and f.addressee_id = target)
         or (f.addressee_id = auth.uid() and f.requester_id = target)
    )
    or exists (
      select 1
      from public.group_members mine
      join public.group_members other on other.group_id = mine.group_id
      where mine.user_id = auth.uid() and mine.left_at is null and other.user_id = target
    )
  )
$$;

grant execute on all functions in schema private to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Permissões das tabelas: tira tudo e devolve só a leitura
-- ---------------------------------------------------------------------------

revoke all on all tables in schema public from anon, authenticated;
revoke all on all tables in schema private from anon, authenticated;

grant select on
  public.profiles,
  public.profile_details,
  public.user_preferences,
  public.friendships,
  public.lastfm_connections,
  public.sync_state,
  public.sync_error_details,
  public.weeks,
  public.items,
  public.item_mbids,
  public.item_aliases,
  public.user_weekly_rankings,
  public.user_ranking_entries,
  public.groups,
  public.group_invites,
  public.group_members,
  public.group_week_charts,
  public.group_chart_entries,
  public.group_chart_listeners,
  public.group_week_members
to authenticated;

-- Tabelas criadas no futuro também começam fechadas.
alter default privileges in schema public revoke all on tables from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Políticas
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.profile_details enable row level security;
alter table public.user_preferences enable row level security;
alter table public.friendships enable row level security;
alter table public.lastfm_connections enable row level security;
alter table public.sync_state enable row level security;
alter table public.sync_error_details enable row level security;
alter table public.weeks enable row level security;
alter table public.items enable row level security;
alter table public.item_mbids enable row level security;
alter table public.item_aliases enable row level security;
alter table public.user_weekly_rankings enable row level security;
alter table public.user_ranking_entries enable row level security;
alter table public.groups enable row level security;
alter table public.group_invites enable row level security;
alter table public.group_members enable row level security;
alter table public.group_week_charts enable row level security;
alter table public.group_chart_entries enable row level security;
alter table public.group_chart_listeners enable row level security;
alter table public.group_week_members enable row level security;
alter table private.lastfm_sessions enable row level security;
alter table private.sync_jobs enable row level security;

-- Perfis
create policy "ver perfis que aparecem para mim" on public.profiles
  for select to authenticated using (private.can_see_profile_row(id));

create policy "perfil completo" on public.profile_details
  for select to authenticated using (private.can_see_full_profile(user_id));

create policy "só o dono" on public.user_preferences
  for select to authenticated using (user_id = auth.uid());

create policy "as duas pessoas" on public.friendships
  for select to authenticated using (auth.uid() in (requester_id, addressee_id));

-- Last.fm e sincronização
create policy "perfil completo" on public.lastfm_connections
  for select to authenticated using (private.can_see_full_profile(user_id));

create policy "quem vê a pessoa" on public.sync_state
  for select to authenticated using (private.can_see_full_profile(user_id));

create policy "só o dono" on public.sync_error_details
  for select to authenticated using (user_id = auth.uid());

-- Catálogo (sem dado pessoal)
create policy "logados" on public.weeks for select to authenticated using (true);
create policy "logados" on public.items for select to authenticated using (true);
create policy "logados" on public.item_mbids for select to authenticated using (true);
create policy "logados" on public.item_aliases for select to authenticated using (true);

-- Rankings do usuário
create policy "perfil completo" on public.user_weekly_rankings
  for select to authenticated using (private.can_see_full_profile(user_id));
create policy "perfil completo" on public.user_ranking_entries
  for select to authenticated using (private.can_see_full_profile(user_id));

-- Grupos: só membros ativos
create policy "membros" on public.groups
  for select to authenticated using (private.is_group_member(id));

create policy "admin sempre; membros com as entradas abertas" on public.group_invites
  for select to authenticated using (
    private.is_group_admin(group_id)
    or (private.is_group_member(group_id)
        and exists (select 1 from public.groups g where g.id = group_id and g.entries_open))
  );

create policy "membros" on public.group_members
  for select to authenticated using (private.is_group_member(group_id));

create policy "membros" on public.group_week_charts
  for select to authenticated using (private.is_group_member(group_id));
create policy "membros" on public.group_chart_entries
  for select to authenticated using (private.is_group_member(group_id));
create policy "membros" on public.group_chart_listeners
  for select to authenticated using (private.is_group_member(group_id));
create policy "membros" on public.group_week_members
  for select to authenticated using (private.is_group_member(group_id));

-- private.lastfm_sessions e private.sync_jobs: sem política = ninguém além do servidor.

-- ---------------------------------------------------------------------------
-- Semanas congeladas não mudam
-- ---------------------------------------------------------------------------

create or replace function private.block_frozen_chart_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Excluir o grupo apaga os charts junto (o grupo já não existe aqui).
  if tg_op = 'DELETE' and not exists (select 1 from public.groups g where g.id = old.group_id) then
    return old;
  end if;
  if tg_table_name = 'group_week_charts' then
    if old.frozen then
      raise exception 'frozen-week' using errcode = 'P0001';
    end if;
  elsif exists (
    select 1 from public.group_week_charts c
    where c.group_id = old.group_id and c.week_id = old.week_id and c.category = old.category and c.frozen
  ) then
    raise exception 'frozen-week' using errcode = 'P0001';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger frozen_charts before update or delete on public.group_week_charts
  for each row execute function private.block_frozen_chart_changes();
create trigger frozen_entries before update or delete on public.group_chart_entries
  for each row execute function private.block_frozen_chart_changes();
create trigger frozen_listeners before update or delete on public.group_chart_listeners
  for each row execute function private.block_frozen_chart_changes();
