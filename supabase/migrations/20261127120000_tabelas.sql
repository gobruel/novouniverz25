-- UNIVER25 — tabelas (Fase 2, etapa 1)
-- Modelo aprovado em 27/11/2026 (docs/regras-do-univer25.md › Quem pode ver o quê).
-- Os rankings semanais pertencem ao usuário; os grupos só os consultam.
-- Nenhuma tabela guarda e-mail: ele fica só em auth.users.

create schema if not exists private;

-- ---------------------------------------------------------------------------
-- Limites (os mesmos de src/domain/constants.ts; um teste compara os dois)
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
    'groupTaglineMax', 80
  )
$$;

create or replace function private.limit_int(key text)
returns int
language sql
immutable
set search_path = ''
as $$ select (public.app_limits() ->> key)::int $$;

create or replace function private.is_valid_handle(h text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select h ~ '^[a-z0-9._]+$'
     and char_length(h) between private.limit_int('handleMin') and private.limit_int('handleMax')
$$;

-- ---------------------------------------------------------------------------
-- Perfis
-- ---------------------------------------------------------------------------

-- Prévia pública: nome, @ e avatar. Conta apagada: removed_at preenchido,
-- handle nulo e nome "Usuário removido".
create table public.profiles (
  id uuid primary key,
  handle text unique check (handle is null or private.is_valid_handle(handle)),
  display_name text not null check (char_length(btrim(display_name)) between 1 and private.limit_int('displayNameMax')),
  avatar_color text not null default '#b9cfff',
  avatar_url text,
  removed_at timestamptz,
  check ((removed_at is null) = (handle is not null))
);

-- Parte do perfil completo (amigos, quem divide grupo ativo e o dono).
create table public.profile_details (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  member_since timestamptz not null default now(),
  age_confirmed_at timestamptz not null
);

-- Preferências que só o dono vê.
create table public.user_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  primary_group_id uuid
);

create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  check (requester_id <> addressee_id),
  check ((status = 'accepted') = (accepted_at is not null))
);
-- Um registro só por par, em qualquer direção.
create unique index friendships_pair on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));

-- ---------------------------------------------------------------------------
-- Last.fm e sincronização (só as tabelas; a integração vem depois)
-- ---------------------------------------------------------------------------

create table public.lastfm_connections (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  username text not null,
  connected_at timestamptz not null default now()
);
-- Cada usuário do Last.fm fica ligado a uma única conta.
create unique index lastfm_connections_username on public.lastfm_connections (lower(username));

-- Chave da sessão do Last.fm: só o servidor lê (schema sem acesso pelo navegador).
create table private.lastfm_sessions (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  session_key text not null
);

-- Estado visível a quem pode ver a pessoa.
create table public.sync_state (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  status text not null default 'idle' check (status in ('idle', 'queued', 'syncing', 'ok', 'error')),
  failure_kind text check (failure_kind in ('temporary', 'permanent')),
  last_success_at timestamptz,
  last_attempt_at timestamptz,
  next_retry_at timestamptz,
  updated_at timestamptz not null default now(),
  check ((status = 'error') = (failure_kind is not null))
);

-- Detalhe do erro e "Tentar novamente": só o dono.
create table public.sync_error_details (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  error_code text,
  message text,
  attempts int not null default 0,
  retry_available_at timestamptz
);

create table private.sync_jobs (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('backfill', 'weekly')),
  week_id date,
  status text not null default 'queued' check (status in ('queued', 'running', 'done', 'failed')),
  attempts int not null default 0,
  run_after timestamptz not null default now(),
  last_error text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Semanas, itens e rankings do usuário
-- ---------------------------------------------------------------------------

-- id = a sexta-feira (Brasília). Janela: start_at até end_at, sem incluir o fim.
create table public.weeks (
  id date primary key check (extract(isodow from id) = 5),
  start_at timestamptz not null,
  end_at timestamptz not null,
  status text not null default 'open' check (status in ('open', 'closing', 'closed')),
  closed_at timestamptz,
  check (end_at > start_at)
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('artist', 'track', 'album')),
  name text not null,
  artist_name text,
  normalized_name text not null,
  normalized_artist text not null default '',
  image_url text,
  created_at timestamptz not null default now()
);
create index items_key on public.items (category, normalized_artist, normalized_name);

create table public.item_mbids (
  category text not null check (category in ('artist', 'track', 'album')),
  mbid text not null,
  item_id uuid not null references public.items (id) on delete cascade,
  primary key (category, mbid)
);

create table public.item_aliases (
  category text not null check (category in ('artist', 'track', 'album')),
  normalized_artist text not null default '',
  normalized_name text not null,
  item_id uuid not null references public.items (id) on delete cascade,
  source text not null default 'auto' check (source in ('auto', 'manual')),
  created_at timestamptz not null default now(),
  primary key (category, normalized_artist, normalized_name)
);

-- "ok" com entradas, "empty" (buscou e não ouviu nada) ou "failed" (a busca falhou até o prazo).
create table public.user_weekly_rankings (
  user_id uuid not null references public.profiles (id) on delete cascade,
  week_id date not null references public.weeks (id),
  category text not null check (category in ('artist', 'track', 'album')),
  status text not null default 'ok' check (status in ('ok', 'empty', 'failed')),
  failure_kind text check (failure_kind in ('temporary', 'permanent')),
  fetched_at timestamptz not null default now(),
  primary key (user_id, week_id, category)
);

-- Até 25 por categoria. Itens empatados dividem a posição.
create table public.user_ranking_entries (
  user_id uuid not null,
  week_id date not null,
  category text not null,
  item_id uuid not null references public.items (id),
  position smallint not null check (position between 1 and private.limit_int('individualRankingSize')),
  plays int not null check (plays > 0),
  primary key (user_id, week_id, category, item_id),
  foreign key (user_id, week_id, category) references public.user_weekly_rankings (user_id, week_id, category) on delete cascade
);

-- ---------------------------------------------------------------------------
-- Grupos
-- ---------------------------------------------------------------------------

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (char_length(btrim(name)) between 1 and private.limit_int('groupNameMax')),
  tagline text check (tagline is null or char_length(tagline) <= private.limit_int('groupTaglineMax')),
  chart_size smallint not null check (chart_size in (10, 15, 25)),
  -- Sempre uma sexta-feira, a partir da mínima.
  start_date date not null check (extract(isodow from start_date) = 5 and start_date >= date '2025-01-03'),
  policy text not null default 'next-full-week' check (policy in ('next-full-week')),
  status text not null default 'draft' check (status in ('draft', 'started')),
  started_at timestamptz,
  entries_open boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  -- Rascunho parado: entrada, saída ou configuração pelo administrador.
  last_activity_at timestamptz not null default now(),
  check ((status = 'started') = (started_at is not null))
);

alter table public.user_preferences
  add constraint user_preferences_primary_group foreign key (primary_group_id) references public.groups (id) on delete set null;

-- Código de convite separado: com as entradas fechadas, só o administrador o vê.
create table public.group_invites (
  group_id uuid primary key references public.groups (id) on delete cascade,
  code text not null unique check (code = upper(code))
);

-- Quem saiu continua aqui (aparece nas semanas antigas).
create table public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id),
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  -- Entrada depois do início: conta a partir desta semana (sexta).
  counts_from_week date check (counts_from_week is null or extract(isodow from counts_from_week) = 5),
  left_at timestamptz,
  left_reason text check (left_reason in ('left', 'removed', 'account-deleted')),
  check ((left_at is null) = (left_reason is null)),
  check (left_at is null or role = 'member')
);
-- Uma participação ativa por pessoa e um administrador ativo por grupo.
create unique index group_members_active on public.group_members (group_id, user_id) where left_at is null;
create unique index group_members_one_admin on public.group_members (group_id) where role = 'admin' and left_at is null;
create index group_members_user on public.group_members (user_id) where left_at is null;

-- Charts guardados. No rascunho, cada recálculo substitui as semanas;
-- "Iniciar grupo" congela (frozen) e o banco recusa mudanças nelas.
create table public.group_week_charts (
  group_id uuid not null references public.groups (id) on delete cascade,
  week_id date not null references public.weeks (id),
  category text not null check (category in ('artist', 'track', 'album')),
  status text not null default 'closed' check (status in ('closing', 'closed')),
  frozen boolean not null default false,
  stats jsonb not null default '{}'::jsonb,
  closed_at timestamptz,
  primary key (group_id, week_id, category)
);

create table public.group_chart_entries (
  group_id uuid not null,
  week_id date not null,
  category text not null,
  item_id uuid not null references public.items (id),
  position smallint not null check (position >= 1),
  points numeric(6, 1) not null,
  plays int not null,
  movement text not null check (movement in ('new', 're-entry', 'up', 'down', 'same')),
  delta smallint,
  peak smallint not null,
  weeks_on_chart smallint not null,
  primary key (group_id, week_id, category, item_id),
  foreign key (group_id, week_id, category) references public.group_week_charts (group_id, week_id, category) on delete cascade
);

create table public.group_chart_listeners (
  group_id uuid not null,
  week_id date not null,
  category text not null,
  item_id uuid not null,
  user_id uuid not null references public.profiles (id),
  plays int not null,
  primary key (group_id, week_id, category, item_id, user_id),
  foreign key (group_id, week_id, category, item_id) references public.group_chart_entries (group_id, week_id, category, item_id) on delete cascade
);

-- Quem contou na semana (had_data = false: fechou sem os dados, 0 pontos).
create table public.group_week_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  week_id date not null references public.weeks (id),
  user_id uuid not null references public.profiles (id),
  had_data boolean not null,
  primary key (group_id, week_id, user_id)
);
