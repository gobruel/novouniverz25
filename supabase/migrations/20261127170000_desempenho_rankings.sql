-- UNIVER25 — leitura rápida dos rankings (Fase 2, etapa 2, parte 7)
-- Achado no teste com 4 perfis reais (27/11/2026): com o histórico desde
-- 03/01/2025 (~7.500 posições por pessoa), a regra "perfil completo" rodava
-- uma função com subconsultas para cada linha da tabela e a leitura estourava
-- o tempo do banco. A regra de quem pode ver NÃO muda (o dono, amigos e quem
-- divide um grupo ativo); só passa a ser calculada uma vez por consulta.

create or replace function private.full_profile_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() where auth.uid() is not null
  union
  select case when f.requester_id = auth.uid() then f.addressee_id else f.requester_id end
  from public.friendships f
  where f.status = 'accepted' and auth.uid() in (f.requester_id, f.addressee_id)
  union
  select b.user_id
  from public.group_members a
  join public.group_members b on b.group_id = a.group_id
  where a.user_id = auth.uid() and a.left_at is null and b.left_at is null
$$;

revoke execute on function private.full_profile_ids() from public;
grant execute on function private.full_profile_ids() to anon, authenticated;

-- "(select …)" faz o Postgres calcular a lista uma vez, não por linha.
drop policy "perfil completo" on public.user_weekly_rankings;
create policy "perfil completo" on public.user_weekly_rankings
  for select to authenticated using (user_id in (select private.full_profile_ids()));

drop policy "perfil completo" on public.user_ranking_entries;
create policy "perfil completo" on public.user_ranking_entries
  for select to authenticated using (user_id in (select private.full_profile_ids()));

drop policy "perfil completo" on public.profile_details;
create policy "perfil completo" on public.profile_details
  for select to authenticated using (user_id in (select private.full_profile_ids()));

drop policy "perfil completo" on public.lastfm_connections;
create policy "perfil completo" on public.lastfm_connections
  for select to authenticated using (user_id in (select private.full_profile_ids()));

drop policy "quem vê a pessoa" on public.sync_state;
create policy "quem vê a pessoa" on public.sync_state
  for select to authenticated using (user_id in (select private.full_profile_ids()));
