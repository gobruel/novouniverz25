-- UNIVER25 — fila de sincronização do Last.fm (Fase 2, etapa 2, parte 4)
-- regras-do-univer25.md › Last.fm › Sincronização. O servidor pega um trabalho
-- por vez (sem dois processos no mesmo), grava os rankings e conclui, adia
-- (falha temporária) ou encerra (falha permanente). A pessoa vê o progresso.

-- Intervalo mínimo do "Tentar novamente" (src/domain/constants.ts › SYNC).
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
    'syncRetryMinMinutes', 15
  )
$$;

-- Progresso da busca (semanas feitas / semanas a buscar), visível a quem vê o estado.
alter table public.sync_state add column progress_done int, add column progress_total int;

-- Quando o trabalho começou (para devolver à fila um trabalho abandonado por um processo que caiu).
alter table private.sync_jobs add column started_at timestamptz;
create index sync_jobs_next on private.sync_jobs (run_after, id) where status = 'queued';

-- Quando a foto/capa foi procurada (achada ou não), para não procurar de novo a cada semana.
alter table public.items add column image_checked_at timestamptz;

-- Pega o próximo trabalho pronto. Trabalho "running" há mais de 15 min volta para a fila.
create or replace function public.claim_sync_job()
returns table (id bigint, user_id uuid, kind text, week_id date, attempts int)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare j private.sync_jobs;
begin
  update private.sync_jobs s set status = 'queued'
  where s.status = 'running' and s.started_at < now() - interval '15 minutes';

  select * into j from private.sync_jobs s
  where s.status = 'queued' and s.run_after <= now()
  order by s.run_after, s.id
  for update skip locked
  limit 1;
  if j.id is null then return; end if;

  update private.sync_jobs s set status = 'running', attempts = s.attempts + 1, started_at = now() where s.id = j.id;
  insert into public.sync_state (user_id, status, last_attempt_at, updated_at) values (j.user_id, 'syncing', now(), now())
  on conflict (user_id) do update set status = 'syncing', failure_kind = null, last_attempt_at = now(), next_retry_at = null, updated_at = now();

  return query select j.id, j.user_id, j.kind, j.week_id, j.attempts + 1;
end;
$$;

-- Fecha um trabalho.
--   done: concluído. Sem outro trabalho da pessoa na fila, o estado vira "ok".
--   retry: falha temporária; volta para a fila em p_retry_at. A pessoa vê a falha, a próxima tentativa e o botão.
--   failed: falha permanente (perfil privado, autorização revogada…); sem nova tentativa.
create or replace function public.finish_sync_job(
  p_job bigint, p_outcome text, p_code text default null, p_message text default null, p_retry_at timestamptz default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare u uuid;
begin
  if p_outcome not in ('done', 'retry', 'failed') then perform private.fail('invalid'); end if;
  if p_outcome = 'retry' and p_retry_at is null then perform private.fail('invalid'); end if;

  update private.sync_jobs set
    status = case p_outcome when 'done' then 'done' when 'retry' then 'queued' else 'failed' end,
    run_after = coalesce(p_retry_at, run_after),
    last_error = case when p_outcome = 'done' then null else concat_ws(': ', p_code, p_message) end,
    started_at = null
  where id = p_job and status = 'running'
  returning user_id into u;
  if u is null then return; end if; -- já fechado (ou devolvido à fila)

  if p_outcome = 'done' then
    if not exists (select 1 from private.sync_jobs where user_id = u and status in ('queued', 'running')) then
      update public.sync_state set status = 'ok', failure_kind = null, last_success_at = now(), next_retry_at = null,
        progress_done = null, progress_total = null, updated_at = now()
      where user_id = u;
      delete from public.sync_error_details where user_id = u;
    end if;
  else
    update public.sync_state set status = 'error',
      failure_kind = case p_outcome when 'retry' then 'temporary' else 'permanent' end,
      next_retry_at = p_retry_at, updated_at = now()
    where user_id = u;
    insert into public.sync_error_details (user_id, error_code, message) values (u, p_code, p_message)
    on conflict (user_id) do update set error_code = excluded.error_code, message = excluded.message;
  end if;
end;
$$;

-- "Tentar novamente" (só o dono): com o Last.fm conectado, depois de uma falha,
-- e respeitando o intervalo mínimo desde a última tentativa.
create or replace function public.request_resync()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_user();
  s public.sync_state;
begin
  if not exists (select 1 from public.lastfm_connections where user_id = u) then perform private.fail('not-connected'); end if;
  select * into s from public.sync_state where user_id = u;
  if s.status is distinct from 'error' then perform private.fail('not-failed'); end if;
  if s.last_attempt_at > now() - make_interval(mins => private.limit_int('syncRetryMinMinutes')) then perform private.fail('too-soon'); end if;

  -- Trabalho adiado volta já; falha permanente (depois de corrigir no Last.fm) ganha um trabalho novo.
  update private.sync_jobs set run_after = now() where user_id = u and status = 'queued';
  if not found then
    insert into private.sync_jobs (user_id, kind) values (u, 'backfill');
  end if;
  update public.sync_state set status = 'queued', failure_kind = null, next_retry_at = null, updated_at = now() where user_id = u;
end;
$$;

revoke execute on function public.claim_sync_job() from public, anon, authenticated;
revoke execute on function public.finish_sync_job(bigint, text, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.claim_sync_job() to service_role;
grant execute on function public.finish_sync_job(bigint, text, text, text, timestamptz) to service_role;
revoke execute on function public.request_resync() from public, anon;
grant execute on function public.request_resync() to authenticated, service_role;

-- A sessão do Last.fm fica no schema private (fora da API); só o servidor lê, por aqui.
create or replace function public.lastfm_session_key(p_user uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$ select session_key from private.lastfm_sessions where user_id = p_user $$;

revoke execute on function public.lastfm_session_key(uuid) from public, anon, authenticated;
grant execute on function public.lastfm_session_key(uuid) to service_role;
