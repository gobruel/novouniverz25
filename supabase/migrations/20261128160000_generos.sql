-- UNIVER25 — Fase 3, lote C, fatia 10: gênero dos itens (Mix de gêneros)
-- Regras: docs/regras-do-univer25.md › Social da Fase 3 › Estatísticas do grupo.
--
-- O gênero do artista é a tag mais forte do Last.fm (artist.getTopTags) que cai
-- num dos 5 gêneros (lista em src/data/genres.ts; decidido em 28/11/2026: no
-- máximo 5). Buscado pela rotina e renovado junto com a foto (90 dias). Música e
-- álbum herdam o gênero do artista. Só o servidor grava.

alter table public.items
  add column genre text check (genre in ('pop', 'rock', 'hip-hop', 'eletronica', 'brasileira')),
  add column genre_checked_at timestamptz;

create index items_artist_genre_pending on public.items (genre_checked_at nulls first) where category = 'artist';

-- Música e álbum novos herdam o gênero do artista (se ele já tiver).
create or replace function private.inherit_genre()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.category <> 'artist' and new.genre is null and new.normalized_artist <> '' then
    select a.genre into new.genre
    from public.items a
    where a.category = 'artist' and a.normalized_name = new.normalized_artist and a.genre is not null
    limit 1;
  end if;
  return new;
end;
$$;

create trigger items_inherit_genre
  before insert on public.items
  for each row execute function private.inherit_genre();

-- Gênero de um artista (null: nenhuma tag da lista); passa para as músicas e álbuns dele.
create or replace function public.set_artist_genre(p_item uuid, p_genre text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare n text;
begin
  update public.items set genre = p_genre, genre_checked_at = now()
  where id = p_item and category = 'artist'
  returning normalized_name into n;
  if n is null then return; end if;
  update public.items set genre = p_genre
  where category in ('track', 'album') and normalized_artist = n and genre is distinct from p_genre;
end;
$$;

revoke execute on function private.inherit_genre(), public.set_artist_genre(uuid, text) from public, anon, authenticated;
grant execute on function public.set_artist_genre(uuid, text) to service_role;
