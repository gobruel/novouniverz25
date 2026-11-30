-- Charts especiais (regras › Charts especiais, 29/11/2026):
-- 1) comentários e reações também num período especial ("mensal-2026-11", "meio-do-ano-2026", "fim-de-ano-2026");
--    period = '' é o chart semanal. week_id guarda a sexta da última semana do período.
-- 2) aviso no sino quando fecha a última semana de um período.

alter table public.item_comments add column period text not null default ''
  check (period = '' or period ~ '^(mensal-\d{4}-\d{2}|meio-do-ano-\d{4}|fim-de-ano-\d{4})$');
drop index public.item_comments_item;
create index item_comments_item on public.item_comments (group_id, week_id, period, category, item_id, created_at);

alter table public.item_reactions add column period text not null default ''
  check (period = '' or period ~ '^(mensal-\d{4}-\d{2}|meio-do-ano-\d{4}|fim-de-ano-\d{4})$');
alter table public.item_reactions drop constraint item_reactions_pkey;
alter table public.item_reactions add primary key (group_id, week_id, period, category, item_id, user_id, emoji);

-- As funções ganham p_period (padrão '' = semanal). As versões antigas saem para não haver duas assinaturas.
drop function public.add_item_comment(uuid, date, text, uuid, text);
drop function public.toggle_item_reaction(uuid, date, text, uuid, text);
drop function public.week_interaction_counts(uuid, date, text);
drop function public.item_interaction(uuid, date, text, uuid);

create function public.add_item_comment(p_group uuid, p_week date, p_category text, p_item uuid, p_body text, p_period text default '')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_member(p_group);
  b text := private.clean_body(p_body, private.limit_int('commentMax'));
  new_id uuid;
begin
  if not exists (select 1 from public.items i where i.id = p_item and i.category = p_category) then
    perform private.fail('invalid');
  end if;
  insert into public.item_comments (group_id, week_id, period, category, item_id, author_id, body)
  values (p_group, p_week, coalesce(p_period, ''), p_category, p_item, u, b) returning item_comments.id into new_id;
  insert into public.group_events (group_id, kind, actor_id, week_id, category, item_id, comment_id)
  values (p_group, 'item-comment', u, p_week, p_category, p_item, new_id);
  perform private.notify_mentions(p_group, b, p_week, null, new_id);
  return new_id;
end;
$$;

create function public.toggle_item_reaction(p_group uuid, p_week date, p_category text, p_item uuid, p_emoji text, p_period text default '')
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_member(p_group);
  per text := coalesce(p_period, '');
begin
  if p_emoji is null or not (p_emoji = any (private.reaction_emojis())) then perform private.fail('invalid-emoji'); end if;
  delete from public.item_reactions
  where group_id = p_group and week_id = p_week and period = per and category = p_category and item_id = p_item and user_id = u and emoji = p_emoji;
  if found then return false; end if;
  if not exists (select 1 from public.items i where i.id = p_item and i.category = p_category) then perform private.fail('invalid'); end if;
  insert into public.item_reactions (group_id, week_id, period, category, item_id, user_id, emoji)
  values (p_group, p_week, per, p_category, p_item, u, p_emoji);
  return true;
end;
$$;

create function public.week_interaction_counts(p_group uuid, p_week date, p_category text, p_period text default '')
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare per text := coalesce(p_period, '');
begin
  perform private.require_member(p_group);
  return (
    select coalesce(jsonb_object_agg(item_id, jsonb_build_object('comments', comments, 'reactions', reactions)), '{}'::jsonb)
    from (
      select k.item_id,
             (select count(*) from public.item_comments c
              where c.group_id = p_group and c.week_id = p_week and c.period = per and c.category = p_category and c.item_id = k.item_id
                and not private.is_blocked_between(c.author_id))::int as comments,
             (select count(*) from public.item_reactions r
              where r.group_id = p_group and r.week_id = p_week and r.period = per and r.category = p_category and r.item_id = k.item_id)::int as reactions
      from (
        select c.item_id from public.item_comments c where c.group_id = p_group and c.week_id = p_week and c.period = per and c.category = p_category
        union
        select r.item_id from public.item_reactions r where r.group_id = p_group and r.week_id = p_week and r.period = per and r.category = p_category
      ) k
    ) x
  );
end;
$$;

create function public.item_interaction(p_group uuid, p_week date, p_category text, p_item uuid, p_period text default '')
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare per text := coalesce(p_period, '');
begin
  perform private.require_member(p_group);
  return jsonb_build_object(
    'reactions', (
      select private.reactions_json(coalesce(array_agg(r.user_id), '{}'), coalesce(array_agg(r.emoji), '{}'))
      from public.item_reactions r
      where r.group_id = p_group and r.week_id = p_week and r.period = per and r.category = p_category and r.item_id = p_item
    ),
    'comments', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'body', c.body, 'createdAt', c.created_at, 'editedAt', c.edited_at,
                                          'author', private.person_json(c.author_id)) order by c.created_at)
      from public.item_comments c
      where c.group_id = p_group and c.week_id = p_week and c.period = per and c.category = p_category and c.item_id = p_item
        and not private.is_blocked_between(c.author_id)
    ), '[]'::jsonb)
  );
end;
$$;

grant execute on function public.add_item_comment(uuid, date, text, uuid, text, text) to authenticated;
grant execute on function public.toggle_item_reaction(uuid, date, text, uuid, text, text) to authenticated;
grant execute on function public.week_interaction_counts(uuid, date, text, text) to authenticated;
grant execute on function public.item_interaction(uuid, date, text, uuid, text) to authenticated;
revoke execute on function public.add_item_comment(uuid, date, text, uuid, text, text) from anon, public;
revoke execute on function public.toggle_item_reaction(uuid, date, text, uuid, text, text) from anon, public;
revoke execute on function public.week_interaction_counts(uuid, date, text, text) from anon, public;
revoke execute on function public.item_interaction(uuid, date, text, uuid, text) from anon, public;

-- ---------------------------------------------------------------------------
-- Aviso no sino: o especial saiu
-- ---------------------------------------------------------------------------

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('friend-request', 'friend-accepted', 'chart-closed', 'group-invite', 'mention', 'special-chart'));
alter table public.notifications add column period text;
create unique index notifications_special_once on public.notifications (user_id, group_id, period) where kind = 'special-chart';

-- Períodos que terminam na semana que começa na sexta p_week (fecha na quinta p_week + 6).
-- A semana seguinte fecha em outro mês/semestre/ano => esta é a última do período.
create or replace function private.special_periods_closed_by(p_week date)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array_remove(array[
    case when date_trunc('month', p_week + 6) <> date_trunc('month', p_week + 13) then 'mensal-' || to_char(p_week + 6, 'YYYY-MM') end,
    case when extract(month from p_week + 6) = 6 and extract(month from p_week + 13) = 7 then 'meio-do-ano-' || to_char(p_week + 6, 'YYYY') end,
    case when extract(year from p_week + 6) <> extract(year from p_week + 13) then 'fim-de-ano-' || to_char(p_week + 6, 'YYYY') end
  ], null)
$$;

-- Mesmo corpo de antes + o aviso dos especiais (só semanas recentes, como o "chart fechado").
create or replace function private.notify_chart_closed(p_group uuid, p_week date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.group_week_charts c where c.group_id = p_group and c.week_id = p_week and c.frozen) < 3 then
    return;
  end if;
  if p_week + 7 < (now() at time zone 'America/Sao_Paulo')::date - private.limit_int('chartClosedNotifyDays') then
    return;
  end if;
  insert into public.notifications (user_id, kind, group_id, week_id)
  select m.user_id, 'chart-closed', p_group, p_week
  from public.group_members m
  where m.group_id = p_group and m.left_at is null
  on conflict do nothing;
  insert into public.group_events (group_id, kind, week_id) values (p_group, 'chart-closed', p_week) on conflict do nothing;
  insert into public.notifications (user_id, kind, group_id, week_id, period)
  select m.user_id, 'special-chart', p_group, p_week, per
  from public.group_members m, unnest(private.special_periods_closed_by(p_week)) as per
  where m.group_id = p_group and m.left_at is null
  on conflict do nothing;
end;
$$;

create or replace function public.list_notifications(p_limit int default 30)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(row_to_json(x) order by x."createdAt" desc), '[]'::jsonb)
  from (
    select n.id, n.kind, n.created_at as "createdAt", n.read_at as "readAt",
           to_char(n.week_id, 'YYYY-MM-DD') as "week",
           n.period as "period",
           case when a.id is null or a.removed_at is not null then null else jsonb_build_object(
             'id', a.id, 'handle', a.handle, 'displayName', a.display_name,
             'avatarColor', a.avatar_color, 'avatarUrl', a.avatar_url) end as actor,
           case when g.id is null then null else jsonb_build_object('id', g.id, 'slug', g.slug, 'name', g.name) end as "group",
           case when i.id is null then null else jsonb_build_object(
             'id', i.id, 'expiresAt', i.expires_at,
             'block', case when i.expires_at <= now() then 'expired' else private.join_block(g, auth.uid()) end) end as invitation,
           case when n.kind <> 'mention' then null
                when n.comment_id is not null then (select jsonb_build_object('on', 'comment', 'category', c.category, 'itemName', it.name)
                                                    from public.item_comments c join public.items it on it.id = c.item_id where c.id = n.comment_id)
                else jsonb_build_object('on', 'post') end as mention
    from public.notifications n
    left join public.profiles a on a.id = n.actor_id
    left join public.groups g on g.id = n.group_id
    left join public.group_invitations i on i.id = n.invitation_id
    where n.user_id = auth.uid()
      and (n.actor_id is null or not private.is_blocked_between(n.actor_id))
    order by n.created_at desc
    limit least(greatest(coalesce(p_limit, 30), 1), private.limit_int('notificationsShown'))
  ) x
$$;

revoke execute on function private.special_periods_closed_by(date) from public, anon, authenticated;
