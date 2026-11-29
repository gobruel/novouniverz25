-- Teste do redesign (29/11/2026, com o ok do Gabriel para o banco de teste):
-- Personalização do perfil. Capa (uma da lista de 11 degradês, ou nenhuma), cor de
-- destaque (uma de 6) e música do perfil (nome, artista e capa de um item do chart
-- da pessoa). Fica em profile_details: só quem vê o perfil completo enxerga
-- (o dono, amigos e quem divide grupo ativo). Envio de imagem como avatar: [DECIDIR].

alter table public.profile_details
  add column cover text check (cover is null or cover in (
    'por-do-sol', 'univer', 'neon', 'oceano', 'acido', 'brasa', 'palco', 'ceu', 'noite', 'verao', 'grafite')),
  add column accent text check (accent is null or accent in ('roxo', 'rosa', 'verde', 'ouro', 'azul', 'laranja')),
  add column track_name text check (track_name is null or char_length(btrim(track_name)) between 1 and 200),
  add column track_artist text check (track_artist is null or char_length(track_artist) <= 200),
  add column track_image_url text check (track_image_url is null or (char_length(track_image_url) <= 500 and track_image_url ~ '^https://'));

-- Grava as escolhas da própria pessoa (nulo = sem capa, cor padrão, sem música).
create or replace function public.update_profile_look(
  p_cover text, p_accent text, p_track_name text, p_track_artist text, p_track_image_url text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare u uuid := private.require_user();
begin
  if p_track_name is null and (p_track_artist is not null or p_track_image_url is not null) then
    perform private.fail('invalid');
  end if;
  begin
    update public.profile_details
    set cover = p_cover, accent = p_accent,
        track_name = nullif(btrim(p_track_name), ''),
        track_artist = case when nullif(btrim(p_track_name), '') is null then null else p_track_artist end,
        track_image_url = case when nullif(btrim(p_track_name), '') is null then null else p_track_image_url end
    where user_id = u;
  exception when check_violation then
    perform private.fail('invalid');
  end;
end;
$$;

revoke execute on function public.update_profile_look(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.update_profile_look(text, text, text, text, text) to authenticated;

-- A exportação dos dados (LGPD) passa a levar a personalização.
create or replace function public.export_my_data()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare u uuid := private.require_user();
begin
  return jsonb_build_object(
    'exportedAt', now(),
    'profile', (
      select jsonb_build_object('id', p.id, 'handle', p.handle, 'displayName', p.display_name,
                                'avatarUrl', p.avatar_url, 'avatarColor', p.avatar_color,
                                'memberSince', d.member_since, 'ageConfirmedAt', d.age_confirmed_at,
                                'look', jsonb_build_object('cover', d.cover, 'accent', d.accent,
                                  'track', case when d.track_name is null then null
                                    else jsonb_build_object('name', d.track_name, 'artist', d.track_artist, 'imageUrl', d.track_image_url) end))
      from public.profiles p left join public.profile_details d on d.user_id = p.id where p.id = u
    ),
    'privacy', (
      select jsonb_build_object('showTopInPreview', s.show_top_in_preview, 'friendRequests', s.friend_requests,
                                'inSuggestions', s.in_suggestions, 'groupInvites', s.group_invites)
      from private.privacy_of(u) s
    ),
    'lastfm', (
      select jsonb_build_object('username', c.username, 'connectedAt', c.connected_at)
      from public.lastfm_connections c where c.user_id = u
    ),
    'groups', coalesce((
      select jsonb_agg(jsonb_build_object('name', g.name, 'slug', g.slug, 'role', m.role, 'joinedAt', m.joined_at,
                                          'leftAt', m.left_at, 'leftReason', m.left_reason) order by m.joined_at)
      from public.group_members m join public.groups g on g.id = m.group_id where m.user_id = u
    ), '[]'::jsonb),
    'weeklyRankings', coalesce((
      select jsonb_agg(jsonb_build_object('week', to_char(e.week_id, 'YYYY-MM-DD'), 'category', e.category,
                                          'position', e.position, 'name', i.name, 'artist', i.artist_name, 'plays', e.plays)
                       order by e.week_id, e.category, e.position)
      from public.user_ranking_entries e join public.items i on i.id = e.item_id where e.user_id = u
    ), '[]'::jsonb),
    'friends', coalesce((
      select jsonb_agg(jsonb_build_object(
        'handle', o.handle, 'status', f.status,
        'direction', case when f.requester_id = u then 'sent' else 'received' end,
        'since', coalesce(f.accepted_at, f.created_at)))
      from public.friendships f
      join public.profiles o on o.id = case when f.requester_id = u then f.addressee_id else f.requester_id end
      where u in (f.requester_id, f.addressee_id)
    ), '[]'::jsonb),
    'blocked', coalesce((
      select jsonb_agg(jsonb_build_object('handle', o.handle, 'since', b.created_at))
      from public.user_blocks b join public.profiles o on o.id = b.blocked_id where b.blocker_id = u
    ), '[]'::jsonb),
    'reportsMade', coalesce((
      select jsonb_agg(jsonb_build_object('kind', r.target_kind, 'reason', r.reason, 'details', r.details, 'createdAt', r.created_at))
      from public.reports r where r.reporter_id = u
    ), '[]'::jsonb),
    'posts', coalesce((
      select jsonb_agg(jsonb_build_object('group', g.name, 'body', p.body, 'createdAt', p.created_at, 'editedAt', p.edited_at,
                                          'spotifyUrl', p.spotify_url) order by p.created_at)
      from public.group_posts p join public.groups g on g.id = p.group_id where p.author_id = u
    ), '[]'::jsonb),
    'comments', coalesce((
      select jsonb_agg(jsonb_build_object('group', g.name, 'week', to_char(c.week_id, 'YYYY-MM-DD'), 'category', c.category,
                                          'item', i.name, 'body', c.body, 'createdAt', c.created_at, 'editedAt', c.edited_at)
                       order by c.created_at)
      from public.item_comments c join public.groups g on g.id = c.group_id join public.items i on i.id = c.item_id
      where c.author_id = u
    ), '[]'::jsonb),
    'reactions', coalesce((
      select jsonb_agg(x.j order by x.at)
      from (
        select r.created_at as at, jsonb_build_object('on', 'item', 'group', g.name, 'week', to_char(r.week_id, 'YYYY-MM-DD'),
                                                      'item', i.name, 'emoji', r.emoji, 'createdAt', r.created_at) as j
        from public.item_reactions r join public.groups g on g.id = r.group_id join public.items i on i.id = r.item_id
        where r.user_id = u
        union all
        select r.created_at, jsonb_build_object('on', 'post', 'group', g.name, 'emoji', r.emoji, 'createdAt', r.created_at)
        from public.post_reactions r join public.group_posts p on p.id = r.post_id join public.groups g on g.id = p.group_id
        where r.user_id = u
      ) x
    ), '[]'::jsonb)
  );
end;
$$;

