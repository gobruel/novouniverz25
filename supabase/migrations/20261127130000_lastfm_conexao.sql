-- UNIVER25 — conexão com o Last.fm (Fase 2, etapa 2, parte 3)
-- regras-do-univer25.md › Last.fm: conexão por autorização; cada usuário do
-- Last.fm ligado a uma conta só; desconectar e reconectar; semanas fechadas
-- não mudam com a troca. A primeira conexão põe a busca do histórico na fila.

-- Só o servidor chama, depois que o Last.fm devolveu a sessão da autorização.
create or replace function public.connect_lastfm(p_user uuid, p_username text, p_session_key text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  name text := btrim(coalesce(p_username, ''));
  previous text;
begin
  if name = '' or coalesce(p_session_key, '') = '' then perform private.fail('invalid'); end if;
  if not exists (select 1 from public.profiles where id = p_user and removed_at is null) then perform private.fail('not-found'); end if;
  if exists (select 1 from public.lastfm_connections where lower(username) = lower(name) and user_id <> p_user) then
    perform private.fail('lastfm-taken');
  end if;

  select username into previous from public.lastfm_connections where user_id = p_user;

  insert into public.lastfm_connections (user_id, username, connected_at) values (p_user, name, now())
  on conflict (user_id) do update set username = excluded.username, connected_at = excluded.connected_at;
  insert into private.lastfm_sessions (user_id, session_key) values (p_user, p_session_key)
  on conflict (user_id) do update set session_key = excluded.session_key;

  -- Reconectar o mesmo perfil só troca a sessão e tira o erro; perfil novo (ou primeira vez) busca o histórico.
  delete from public.sync_error_details where user_id = p_user;
  if previous is null or lower(previous) <> lower(name) then
    delete from private.sync_jobs where user_id = p_user and status in ('queued', 'running');
    insert into private.sync_jobs (user_id, kind) values (p_user, 'backfill');
    insert into public.sync_state (user_id, status, updated_at) values (p_user, 'queued', now())
    on conflict (user_id) do update set status = 'queued', failure_kind = null, next_retry_at = null, updated_at = now();
  else
    update public.sync_state set status = case when status = 'error' then 'queued' else status end,
      failure_kind = null, next_retry_at = null, updated_at = now()
    where user_id = p_user;
    if not exists (select 1 from private.sync_jobs where user_id = p_user and status in ('queued', 'running')) then
      insert into private.sync_jobs (user_id, kind) values (p_user, 'backfill');
    end if;
  end if;
end;
$$;

-- A própria pessoa desconecta. Os rankings já guardados ficam (pertencem à conta).
create or replace function public.disconnect_lastfm()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare u uuid := private.require_user();
begin
  delete from public.lastfm_connections where user_id = u;
  delete from private.lastfm_sessions where user_id = u;
  delete from private.sync_jobs where user_id = u and status in ('queued', 'running');
  delete from public.sync_error_details where user_id = u;
  update public.sync_state set status = 'idle', failure_kind = null, next_retry_at = null, updated_at = now() where user_id = u;
end;
$$;

revoke execute on function public.connect_lastfm(uuid, text, text) from public, anon, authenticated;
grant execute on function public.connect_lastfm(uuid, text, text) to service_role;
revoke execute on function public.disconnect_lastfm() from public, anon;
grant execute on function public.disconnect_lastfm() to authenticated, service_role;
