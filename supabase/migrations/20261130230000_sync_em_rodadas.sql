-- Sincronização em rodadas: o histórico longo para antes do limite de tempo do
-- servidor e volta para o fim da fila, sem contar como falha nem tentativa.
-- Novo resultado "continue" em finish_sync_job; o resto é igual a 20261127140000.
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
  if p_outcome not in ('done', 'retry', 'failed', 'continue') then perform private.fail('invalid'); end if;
  if p_outcome = 'retry' and p_retry_at is null then perform private.fail('invalid'); end if;

  if p_outcome = 'continue' then
    update private.sync_jobs set status = 'queued', run_after = now(), started_at = null,
      attempts = greatest(attempts - 1, 0)
    where id = p_job and status = 'running';
    return;
  end if;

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
