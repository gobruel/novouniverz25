-- Uma rodada dura no máximo 5 min (maxDuration). Trabalho "running" há mais de
-- 6 min morreu com a rodada: volta para a fila (antes eram 15 min). Resto igual.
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
  where s.status = 'running' and s.started_at < now() - interval '6 minutes';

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
