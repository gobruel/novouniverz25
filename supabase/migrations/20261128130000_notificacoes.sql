-- UNIVER25 — Fase 3, fatia 2: notificações
-- Regras: docs/regras-do-univer25.md › Social da Fase 3 › Notificações.
--
-- Painel no sino com as 30 mais recentes; o navegador relê a cada 60 s (sem
-- tempo real); abrir o painel marca como lidas; apagadas depois de 90 dias.
-- Nesta fatia: pedido de amizade (recebido e aceito) e chart fechado. Convite
-- para grupo e @menção entram com as fatias deles.
-- Ninguém grava pelo navegador: as notificações nascem dentro das funções do banco.

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('friend-request', 'friend-accepted', 'chart-closed')),
  actor_id uuid references public.profiles (id) on delete cascade,
  group_id uuid references public.groups (id) on delete cascade,
  week_id date,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_user_recent on public.notifications (user_id, created_at desc);
-- Um aviso de chart fechado por pessoa, grupo e semana.
create unique index notifications_chart_once on public.notifications (user_id, group_id, week_id) where kind = 'chart-closed';

alter table public.notifications enable row level security;
grant select on public.notifications to authenticated;
create policy "só o dono" on public.notifications
  for select to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Leitura e "lidas"
-- ---------------------------------------------------------------------------

-- As mais recentes da pessoa logada, com o nome de quem agiu e do grupo
-- (o grupo pode ter sido deixado depois; o nome é o que a pessoa já via).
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
           case when a.id is null or a.removed_at is not null then null else jsonb_build_object(
             'id', a.id, 'handle', a.handle, 'displayName', a.display_name,
             'avatarColor', a.avatar_color, 'avatarUrl', a.avatar_url) end as actor,
           case when g.id is null then null else jsonb_build_object('id', g.id, 'slug', g.slug, 'name', g.name) end as "group"
    from public.notifications n
    left join public.profiles a on a.id = n.actor_id
    left join public.groups g on g.id = n.group_id
    where n.user_id = auth.uid()
      -- Quem está bloqueado (em qualquer direção) não aparece.
      and (n.actor_id is null or not private.is_blocked_between(n.actor_id))
    order by n.created_at desc
    limit least(greatest(coalesce(p_limit, 30), 1), private.limit_int('notificationsShown'))
  ) x
$$;

create or replace function public.mark_notifications_read()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications set read_at = now() where user_id = auth.uid() and read_at is null
$$;

-- Limpeza diária (rotina do servidor).
create or replace function public.purge_old_notifications()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare n int;
begin
  delete from public.notifications
  where created_at < now() - make_interval(days => private.limit_int('notificationRetentionDays'));
  get diagnostics n = row_count;
  return n;
end;
$$;

-- ---------------------------------------------------------------------------
-- Amizade: pedido recebido e aceito
-- ---------------------------------------------------------------------------

create or replace function public.send_friend_request(p_to uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_user();
  f public.friendships;
begin
  if p_to = u or not exists (select 1 from public.profiles p where p.id = p_to and p.removed_at is null)
     or private.is_blocked_between(p_to) then
    perform private.fail('invalid');
  end if;
  select * into f from public.friendships x
  where least(x.requester_id, x.addressee_id) = least(u, p_to) and greatest(x.requester_id, x.addressee_id) = greatest(u, p_to)
  for update;
  if f.id is null then
    insert into public.friendships (requester_id, addressee_id) values (u, p_to);
    insert into public.notifications (user_id, kind, actor_id) values (p_to, 'friend-request', u);
  elsif f.status = 'pending' and f.requester_id = p_to then
    update public.friendships set status = 'accepted', accepted_at = now() where id = f.id;
    perform private.friend_request_answered(p_to, u);
  end if;
end;
$$;

-- Pedido de "requester" aceito por "accepter": some o aviso do pedido e quem pediu fica sabendo.
create or replace function private.friend_request_answered(requester uuid, accepter uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.notifications where user_id = accepter and actor_id = requester and kind = 'friend-request';
  insert into public.notifications (user_id, kind, actor_id) values (requester, 'friend-accepted', accepter);
$$;

create or replace function public.accept_friend_request(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_user();
  requester uuid;
begin
  update public.friendships set status = 'accepted', accepted_at = now()
  where id = p_id and status = 'pending' and addressee_id = u
  returning requester_id into requester;
  if requester is null then perform private.fail('invalid'); end if;
  perform private.friend_request_answered(requester, u);
end;
$$;

-- Recusar ou cancelar: o aviso do pedido some.
create or replace function public.remove_friend_request(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_user();
  f public.friendships;
begin
  delete from public.friendships where id = p_id and status = 'pending' and u in (requester_id, addressee_id)
  returning * into f;
  if f.id is null then perform private.fail('invalid'); end if;
  delete from public.notifications where user_id = f.addressee_id and actor_id = f.requester_id and kind = 'friend-request';
end;
$$;

-- Bloquear também apaga os avisos entre as duas pessoas.
create or replace function public.block_user(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare u uuid := private.require_user();
begin
  if p_user = u or not exists (select 1 from public.profiles p where p.id = p_user and p.removed_at is null) then
    perform private.fail('invalid');
  end if;
  insert into public.user_blocks (blocker_id, blocked_id) values (u, p_user) on conflict do nothing;
  delete from public.friendships
  where (requester_id = u and addressee_id = p_user) or (requester_id = p_user and addressee_id = u);
  delete from public.notifications
  where (user_id = u and actor_id = p_user) or (user_id = p_user and actor_id = u);
end;
$$;

-- ---------------------------------------------------------------------------
-- Chart fechado
-- ---------------------------------------------------------------------------

-- Quando as 3 categorias de uma semana ficam congeladas, avisa os membros ativos.
-- Só semanas recentes (terminadas há até chartClosedNotifyDays dias): o histórico
-- antigo gravado de uma vez não vira uma enxurrada de avisos.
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
end;
$$;

create or replace function public.save_group_week_chart(
  p_group uuid, p_week date, p_category text, p_entries jsonb, p_members jsonb, p_stats jsonb, p_frozen boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare e jsonb;
begin
  if exists (select 1 from public.group_week_charts where group_id = p_group and week_id = p_week and category = p_category and frozen) then
    perform private.fail('frozen-week');
  end if;
  delete from public.group_week_charts where group_id = p_group and week_id = p_week and category = p_category;
  insert into public.group_week_charts (group_id, week_id, category, status, frozen, stats, closed_at)
  values (p_group, p_week, p_category, 'closed', false, coalesce(p_stats, '{}'::jsonb), now());

  for e in select * from jsonb_array_elements(coalesce(p_entries, '[]'::jsonb)) loop
    insert into public.group_chart_entries (group_id, week_id, category, item_id, position, points, plays, movement, delta, peak, weeks_on_chart)
    values (p_group, p_week, p_category, (e ->> 'itemId')::uuid, (e ->> 'position')::int, (e ->> 'points')::numeric,
            (e ->> 'plays')::int, e ->> 'movement', (e ->> 'delta')::int, (e ->> 'peak')::int, (e ->> 'weeksOnChart')::int);
    insert into public.group_chart_listeners (group_id, week_id, category, item_id, user_id, plays)
    select p_group, p_week, p_category, (e ->> 'itemId')::uuid, (l ->> 'userId')::uuid, (l ->> 'plays')::int
    from jsonb_array_elements(coalesce(e -> 'listeners', '[]'::jsonb)) as l;
  end loop;

  insert into public.group_week_members (group_id, week_id, user_id, had_data)
  select p_group, p_week, (m ->> 'userId')::uuid, (m ->> 'hadData')::boolean
  from jsonb_array_elements(coalesce(p_members, '[]'::jsonb)) as m
  on conflict (group_id, week_id, user_id) do update set had_data = excluded.had_data;

  if p_frozen then
    update public.group_week_charts set frozen = true where group_id = p_group and week_id = p_week and category = p_category;
    perform private.notify_chart_closed(p_group, p_week);
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Limites (mesmos valores de src/domain/constants.ts)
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
    'groupTaglineMax', 80,
    'syncRetryMinMinutes', 5,
    'reportsPerDay', 10,
    'reportDetailsMax', 500,
    'notificationsShown', 30,
    'notificationRetentionDays', 90,
    'chartClosedNotifyDays', 7
  )
$$;

-- ---------------------------------------------------------------------------
-- Quem pode chamar
-- ---------------------------------------------------------------------------

revoke execute on function
  public.list_notifications(int),
  public.mark_notifications_read(),
  public.purge_old_notifications(),
  private.friend_request_answered(uuid, uuid),
  private.notify_chart_closed(uuid, date)
from public, anon, authenticated;
grant execute on function public.list_notifications(int), public.mark_notifications_read() to authenticated;
grant execute on function public.purge_old_notifications() to service_role;
