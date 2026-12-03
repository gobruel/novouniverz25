-- Artista no card do Spotify do Feed (03/12/2026). O servidor lê da página
-- pública do Spotify ao anexar; posts antigos ficam sem artista.
alter table public.group_posts add column if not exists spotify_artist text;

drop function if exists public.set_post_spotify_meta(uuid, text, text);
create or replace function public.set_post_spotify_meta(p_post uuid, p_title text, p_image text, p_artist text default null)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.group_posts
  set spotify_title = left(nullif(btrim(coalesce(p_title, '')), ''), 200),
      spotify_image = case when p_image ~ '^https://[a-z0-9.-]+\.(scdn\.co|spotifycdn\.com)/' then p_image end,
      spotify_artist = left(nullif(btrim(coalesce(p_artist, '')), ''), 200)
  where id = p_post and attach_kind = 'spotify'
$$;
revoke all on function public.set_post_spotify_meta(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.set_post_spotify_meta(uuid, text, text, text) to service_role;

create or replace function public.group_feed(p_group uuid, p_before timestamptz default null, p_limit int default 20)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_member(p_group);
  return coalesce((
    select jsonb_agg(x.j order by x.created_at desc)
    from (
      select p.created_at, jsonb_build_object(
        'id', p.id, 'body', p.body, 'createdAt', p.created_at, 'editedAt', p.edited_at,
        'author', private.person_json(p.author_id),
        'attachment', case p.attach_kind
          when 'item' then jsonb_build_object('kind', 'item', 'week', to_char(p.attach_week, 'YYYY-MM-DD'),
                                              'category', p.attach_category, 'item', private.item_json(p.attach_item))
          when 'almanac' then jsonb_build_object('kind', 'almanac', 'record', p.attach_record,
                                                 'category', p.attach_category, 'item', private.item_json(p.attach_item))
          when 'spotify' then jsonb_build_object('kind', 'spotify', 'url', p.spotify_url, 'title', p.spotify_title, 'imageUrl', p.spotify_image, 'artist', p.spotify_artist)
        end,
        'reactions', (select private.reactions_json(coalesce(array_agg(r.user_id), '{}'), coalesce(array_agg(r.emoji), '{}'))
                      from public.post_reactions r where r.post_id = p.id)
      ) as j
      from public.group_posts p
      where p.group_id = p_group
        and (p_before is null or p.created_at < p_before)
        and not private.is_blocked_between(p.author_id)
      order by p.created_at desc
      limit least(greatest(coalesce(p_limit, 20), 1), 50)
    ) x
  ), '[]'::jsonb);
end;
$$;
