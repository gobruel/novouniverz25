-- Conquistas do Feed (regras › Conquistas, 08/12/2026): totais por membro no grupo.
-- Só leitura, só para membros ativos. posts = posts no Feed; comments = comentários
-- nos itens do chart; reactions = reações recebidas nos posts (sem contar as próprias).

create or replace function public.achievement_feed_totals(p_group uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_member(p_group);
  return coalesce((
    select jsonb_object_agg(u.user_id, jsonb_build_object(
      'posts', (select count(*) from public.group_posts p where p.group_id = p_group and p.author_id = u.user_id),
      'comments', (select count(*) from public.item_comments c where c.group_id = p_group and c.author_id = u.user_id),
      'reactions', (select count(*) from public.post_reactions r join public.group_posts p on p.id = r.post_id
                    where p.group_id = p_group and p.author_id = u.user_id and r.user_id <> u.user_id)
    ))
    from (
      select author_id as user_id from public.group_posts where group_id = p_group
      union
      select author_id from public.item_comments where group_id = p_group
    ) u
  ), '{}'::jsonb);
end;
$$;

revoke execute on function public.achievement_feed_totals(uuid) from public, anon, authenticated;
grant execute on function public.achievement_feed_totals(uuid) to authenticated;
