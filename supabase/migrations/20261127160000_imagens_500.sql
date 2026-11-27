-- UNIVER25 — imagens do Last.fm em 500×500 (regras › Imagens e cache, 27/11/2026)
-- A URL do Last.fm aceita qualquer tamanho; as gravadas antes vinham em 300×300.
update public.items
set image_url = regexp_replace(image_url, '(lastfm[^/]*/i/u/)[^/]+/', '\1500x500/')
where image_url ~ 'lastfm[^/]*/i/u/';

update public.profiles
set avatar_url = regexp_replace(avatar_url, '(lastfm[^/]*/i/u/)[^/]+/', '\1500x500/')
where avatar_url ~ 'lastfm[^/]*/i/u/';
