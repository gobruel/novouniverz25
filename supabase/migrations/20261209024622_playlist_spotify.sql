-- Playlists no Spotify (08/12/2026), criadas pela conta do app. Uma por chave:
--   grupo:<id do grupo>              renovada com a semana mais recente
--   perfil:<id da pessoa>            renovada com a semana mais recente
--   especial:<id do grupo>:<período> criada uma vez (o especial não muda)
-- Só o servidor (service role) lê e grava: RLS ligado e nenhuma política para anon/authenticated.

create table public.spotify_playlists (
  key text primary key check (key ~ '^(grupo|perfil|especial):[0-9a-f-]{36}(:[a-z0-9-]+)?$'),
  playlist_id text not null check (playlist_id ~ '^[A-Za-z0-9]+$'),
  url text not null check (url ~ '^https://open\.spotify\.com/playlist/[A-Za-z0-9]+$'),
  -- O que está na playlist: a semana (AAAA-MM-DD) ou o período do especial. Null: criada, ainda sem faixas.
  version text,
  track_count smallint not null default 0,
  found_count smallint not null default 0,
  -- Músicas não achadas na busca: [{ "name": ..., "artist": ... }].
  missing jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.spotify_playlists enable row level security;
revoke all on public.spotify_playlists from anon, authenticated;

-- Busca já feita por música (economiza a cota do Spotify). uri null = não achada;
-- uma nova tentativa só depois de alguns dias (regra no servidor).
create table public.item_spotify_tracks (
  item_id uuid primary key references public.items (id) on delete cascade,
  uri text check (uri is null or uri ~ '^spotify:track:[A-Za-z0-9]+$'),
  searched_at timestamptz not null default now()
);
alter table public.item_spotify_tracks enable row level security;
revoke all on public.item_spotify_tracks from anon, authenticated;
