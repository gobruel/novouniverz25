-- UNIVER25 — Mix de gêneros: lista maior (decidido em 28/11/2026)
-- O Gabriel tinha entendido "no máximo 5" como o que aparece na coluna: a lista
-- de gêneros cresce (16, em src/data/genres.ts) e a coluna mostra os 5 maiores.
-- Também guarda as tags do Last.fm de cada artista (as 10 mais fortes), para a
-- lista poder mudar de novo sem buscar tudo outra vez na API.

alter table public.items drop constraint items_genre_check;
-- "brasileira" deixou de existir (virou MPB, Funk, Sertanejo, Samba e pagode): sem gênero até a nova busca.
update public.items set genre = null where genre not in ('pop', 'rock', 'hip-hop', 'eletronica');
alter table public.items add constraint items_genre_check check (genre in (
  'pop', 'rock', 'indie', 'metal', 'hip-hop', 'rnb', 'eletronica', 'k-pop',
  'latina', 'funk', 'mpb', 'sertanejo', 'samba-pagode', 'gospel', 'jazz', 'country'
));
alter table public.items add column lastfm_tags text[];

-- Todos os artistas entram de novo na fila da busca (a rotina refaz com a lista nova e guarda as tags).
update public.items set genre_checked_at = null where category = 'artist';

drop function public.set_artist_genre(uuid, text);
create or replace function public.set_artist_genre(p_item uuid, p_genre text, p_tags text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare n text;
begin
  update public.items set genre = p_genre, lastfm_tags = p_tags[1:10], genre_checked_at = now()
  where id = p_item and category = 'artist'
  returning normalized_name into n;
  if n is null then return; end if;
  update public.items set genre = p_genre
  where category in ('track', 'album') and normalized_artist = n and genre is distinct from p_genre;
end;
$$;

revoke execute on function public.set_artist_genre(uuid, text, text[]) from public, anon, authenticated;
grant execute on function public.set_artist_genre(uuid, text, text[]) to service_role;
