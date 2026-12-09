-- Revisão de 10/12/2026 (avisos do Supabase, sem mudar quem vê o quê).
-- 1) Políticas que releem auth.uid() a cada linha passam a ler uma vez por consulta.
-- 2) Índices nas chaves estrangeiras usadas ao apagar conta, post ou comentário
--    e nas leituras do Feed, do sino e das amizades. As tabelas grandes do
--    catálogo (entradas de chart por item) ficam sem índice novo de propósito.

-- 1) Mesma regra, (select auth.uid()) em vez de auth.uid().
drop policy "só o dono" on public.user_preferences;
create policy "só o dono" on public.user_preferences
  for select to authenticated using (user_id = (select auth.uid()));

drop policy "as duas pessoas" on public.friendships;
create policy "as duas pessoas" on public.friendships
  for select to authenticated using ((select auth.uid()) in (requester_id, addressee_id));

drop policy "só o dono" on public.sync_error_details;
create policy "só o dono" on public.sync_error_details
  for select to authenticated using (user_id = (select auth.uid()));

drop policy "quem bloqueou" on public.user_blocks;
create policy "quem bloqueou" on public.user_blocks
  for select to authenticated using (blocker_id = (select auth.uid()));

drop policy "só o dono" on public.notifications;
create policy "só o dono" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));

-- 2) Índices.
create index if not exists friendships_requester_idx on public.friendships (requester_id);
create index if not exists friendships_addressee_idx on public.friendships (addressee_id);

create index if not exists notifications_actor_idx on public.notifications (actor_id);
create index if not exists notifications_group_idx on public.notifications (group_id);
create index if not exists notifications_post_idx on public.notifications (post_id);
create index if not exists notifications_comment_idx on public.notifications (comment_id);
create index if not exists notifications_invitation_idx on public.notifications (invitation_id);

create index if not exists group_events_actor_idx on public.group_events (actor_id);
create index if not exists group_events_item_idx on public.group_events (item_id);
create index if not exists group_events_comment_idx on public.group_events (comment_id);

create index if not exists group_posts_author_idx on public.group_posts (author_id);
create index if not exists group_posts_attach_item_idx on public.group_posts (attach_item);

create index if not exists item_comments_author_idx on public.item_comments (author_id);
create index if not exists item_comments_item_idx on public.item_comments (item_id);
create index if not exists item_reactions_user_idx on public.item_reactions (user_id);
create index if not exists item_reactions_item_idx on public.item_reactions (item_id);
create index if not exists post_reactions_user_idx on public.post_reactions (user_id);

create index if not exists reports_target_user_idx on public.reports (target_user_id);
create index if not exists sync_jobs_user_idx on private.sync_jobs (user_id);
create index if not exists group_week_members_user_idx on public.group_week_members (user_id);
create index if not exists group_week_members_week_idx on public.group_week_members (week_id);
create index if not exists group_chart_listeners_user_idx on public.group_chart_listeners (user_id);
create index if not exists groups_created_by_idx on public.groups (created_by);
create index if not exists user_preferences_primary_group_idx on public.user_preferences (primary_group_id);
