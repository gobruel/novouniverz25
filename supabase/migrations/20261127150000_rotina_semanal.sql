-- UNIVER25 — rotina semanal e fechamento (Fase 2, etapa 2, parte 5)
-- regras-do-univer25.md › Last.fm › Sincronização e Ciclo de vida do grupo:
-- toda sexta 00h (Brasília) a semana que acabou entra "em fechamento" e cada
-- pessoa conectada entra na fila uma vez. O chart de cada grupo iniciado fecha
-- quando todos os membros que contam terminam; quem ainda falhar depois de 48h
-- fecha sem dados (0 pontos). Chart de grupo iniciado é gravado já congelado.

-- Buscar no Last.fm? As contas fictícias da semente do projeto de teste ficam
-- com false: os usuários delas são inventados e podem existir de verdade.
alter table public.lastfm_connections add column sync_enabled boolean not null default true;

-- Abre a semana (idempotente): cria "em fechamento" e põe na fila quem está
-- conectado e ainda não tem o ranking da semana. Devolve quantos entraram.
create or replace function public.open_week(p_week date)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare n int;
begin
  if extract(isodow from p_week) <> 5 then perform private.fail('invalid'); end if;
  insert into public.weeks (id, start_at, end_at, status)
  values (p_week, (p_week + time '03:00') at time zone 'UTC', (p_week + 7 + time '03:00') at time zone 'UTC', 'closing')
  on conflict (id) do nothing;
  if (select status from public.weeks where id = p_week) = 'closed' then return 0; end if;

  with todo as (
    select c.user_id from public.lastfm_connections c
    where c.sync_enabled
      and not exists (select 1 from public.user_weekly_rankings r where r.user_id = c.user_id and r.week_id = p_week)
      and not exists (select 1 from private.sync_jobs j where j.user_id = c.user_id and j.kind = 'weekly' and j.week_id = p_week)
  ), queued as (
    insert into private.sync_jobs (user_id, kind, week_id) select user_id, 'weekly', p_week from todo returning user_id
  )
  select count(*) into n from queued;

  update public.sync_state s set status = 'queued', updated_at = now()
  where s.status in ('ok', 'idle')
    and exists (select 1 from private.sync_jobs j where j.user_id = s.user_id and j.kind = 'weekly' and j.week_id = p_week and j.status = 'queued');
  return n;
end;
$$;

-- Prazo de 48h vencido: a pessoa fecha a semana sem dados (0 pontos) e a busca daquela semana para.
create or replace function public.mark_week_unavailable(p_user uuid, p_week date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_weekly_rankings (user_id, week_id, category, status, failure_kind)
  select p_user, p_week, c, 'failed', 'temporary' from unnest(array['artist', 'track', 'album']) as c
  on conflict (user_id, week_id, category) do nothing;
  update private.sync_jobs set status = 'failed', last_error = 'prazo de 48h', started_at = null
  where user_id = p_user and kind = 'weekly' and week_id = p_week and status in ('queued', 'running');
end;
$$;

-- Grava o chart de um grupo numa semana, de uma vez (chart, itens, ouvintes e quem contou).
-- p_entries: [{itemId, position, points, plays, movement, delta, peak, weeksOnChart, listeners: [{userId, plays}]}]
-- p_members: [{userId, hadData}]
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
  end if;
end;
$$;

-- Fecha a semana: o chart pessoal e a lista de semanas passam a mostrá-la.
create or replace function public.close_week(p_week date)
returns void
language sql
security definer
set search_path = ''
as $$ update public.weeks set status = 'closed', closed_at = now() where id = p_week and status <> 'closed' $$;

revoke execute on function public.open_week(date) from public, anon, authenticated;
revoke execute on function public.mark_week_unavailable(uuid, date) from public, anon, authenticated;
revoke execute on function public.save_group_week_chart(uuid, date, text, jsonb, jsonb, jsonb, boolean) from public, anon, authenticated;
revoke execute on function public.close_week(date) from public, anon, authenticated;
grant execute on function public.open_week(date) to service_role;
grant execute on function public.mark_week_unavailable(uuid, date) to service_role;
grant execute on function public.save_group_week_chart(uuid, date, text, jsonb, jsonb, jsonb, boolean) to service_role;
grant execute on function public.close_week(date) to service_role;
