-- UNIVER25 — Fase 3, lote D, fatia 13: novo código de convite e exportação dos dados (LGPD)
-- Decidido em 28/11/2026:
-- - Código: só "gerar novo código" (o administrador); o antigo e o link param na hora.
--   "Cancelar" continua sendo fechar as entradas.
-- - Exportação: um arquivo JSON, baixado na hora pela própria pessoa, com o que é dela.
--   De outras pessoas, só o @ (amizades, bloqueios, autores de nada além dela mesma).

-- ---------------------------------------------------------------------------
-- Novo código de convite
-- ---------------------------------------------------------------------------

create or replace function public.regenerate_invite_code(p_group uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  g public.groups;
  v_code text;
begin
  perform private.require_user();
  g := private.admin_group(p_group);
  v_code := private.new_invite_code(g.name);
  update public.group_invites set code = v_code where group_id = g.id;
  update public.groups set last_activity_at = now() where id = g.id;
  return v_code;
end;
$$;

-- ---------------------------------------------------------------------------
-- Exportação dos dados da pessoa logada
-- ---------------------------------------------------------------------------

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
                                'memberSince', d.member_since, 'ageConfirmedAt', d.age_confirmed_at)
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

revoke execute on function public.regenerate_invite_code(uuid), public.export_my_data() from public, anon, authenticated;
grant execute on function public.regenerate_invite_code(uuid), public.export_my_data() to authenticated;
