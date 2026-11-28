-- UNIVER25 — Fase 3, lote A: fatias 3 (convite pela plataforma) e 4 (privacidade do perfil)
-- Regras: docs/regras-do-univer25.md › Social da Fase 3 › Notificações (convite) e Privacidade do perfil.
--
-- Convite: qualquer membro ativo, com as entradas abertas, convida pelo @ completo.
-- Vale 7 dias; respeita os limites (de novo na hora de aceitar), o bloqueio
-- (silencioso: o mesmo erro de "@ não encontrado") e a privacidade de quem recebe.
-- Aceito ou recusado pela própria notificação (apagar o convite apaga o aviso).
--
-- Privacidade: 4 interruptores. Sem linha = o padrão. A prévia pública só ganha
-- o #1 de cada categoria da última semana fechada, e só com o interruptor ligado.

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------

create table public.privacy_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  -- Top 1 da semana na prévia (quem não é amigo nem divide grupo, e visitantes).
  show_top_in_preview boolean not null default false,
  -- Quem pode pedir amizade.
  friend_requests text not null default 'everyone' check (friend_requests in ('everyone', 'shared-groups')),
  -- Aparecer em "Dos seus grupos" (sugestões).
  in_suggestions boolean not null default true,
  -- Quem pode convidar para grupo.
  group_invites text not null default 'everyone' check (group_invites in ('everyone', 'friends')),
  updated_at timestamptz not null default now()
);

create table public.group_invitations (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  inviter_id uuid not null references public.profiles (id) on delete cascade,
  invitee_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  -- Um convite por pessoa e grupo (um vencido é trocado pelo novo).
  unique (group_id, invitee_id),
  check (inviter_id <> invitee_id)
);
create index group_invitations_invitee on public.group_invitations (invitee_id);
create index group_invitations_inviter on public.group_invitations (inviter_id);

alter table public.privacy_settings enable row level security;
alter table public.group_invitations enable row level security;

-- Quem vê o perfil completo vê as opções (as sugestões e os botões dependem delas);
-- os demais recebem só o que precisam pela prévia (get_profile_preview).
grant select on public.privacy_settings to authenticated;
create policy "perfil completo" on public.privacy_settings
  for select to authenticated using (user_id in (select private.full_profile_ids()));
-- public.group_invitations: sem permissão para o navegador; tudo pelas funções.

-- O aviso do convite vive junto com o convite.
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('friend-request', 'friend-accepted', 'chart-closed', 'group-invite'));
alter table public.notifications add column invitation_id uuid references public.group_invitations (id) on delete cascade;

-- ---------------------------------------------------------------------------
-- Apoio
-- ---------------------------------------------------------------------------

-- Opções de uma pessoa (o padrão quando ela nunca mexeu).
create or replace function private.privacy_of(u uuid)
returns public.privacy_settings
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select s from public.privacy_settings s where s.user_id = u),
    row(u, false, 'everyone', true, 'everyone', now())::public.privacy_settings
  )
$$;

-- Entrada no grupo (código ou convite): depois do início, conta a partir da próxima semana inteira.
create or replace function private.add_member(g public.groups, u uuid)
returns date
language plpgsql
security definer
set search_path = ''
as $$
declare counts_from date;
begin
  if g.status = 'started' then counts_from := private.next_full_week_start(now()); end if;
  insert into public.group_members (group_id, user_id, role, counts_from_week) values (g.id, u, 'member', counts_from);
  update public.groups set last_activity_at = now() where id = g.id;
  update public.user_preferences set primary_group_id = coalesce(primary_group_id, g.id) where user_id = u;
  -- Entrou: os convites para este grupo deixam de valer.
  delete from public.group_invitations where group_id = g.id and invitee_id = u;
  return counts_from;
end;
$$;

create or replace function public.join_group(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_user();
  g public.groups;
  block text;
  counts_from date;
begin
  perform 1 from public.profiles where id = u for update;
  select gr.* into g from public.groups gr join public.group_invites i on i.group_id = gr.id
  where i.code = upper(btrim(coalesce(p_code, '')))
  for update of gr;
  if g.id is null then perform private.fail('invalid-invite'); end if;
  block := private.join_block(g, u);
  if block is not null then perform private.fail(block); end if;
  counts_from := private.add_member(g, u);
  return jsonb_build_object('id', g.id, 'slug', g.slug, 'countsFromWeek', counts_from);
end;
$$;

-- ---------------------------------------------------------------------------
-- Convite pela plataforma
-- ---------------------------------------------------------------------------

create or replace function public.invite_to_group(p_group uuid, p_handle text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_user();
  g public.groups;
  target public.profiles;
  existing public.group_invitations;
  inv uuid;
begin
  select * into g from public.groups where id = p_group for update;
  if g.id is null or not private.is_group_member(p_group) then perform private.fail('not-allowed'); end if;
  if not g.entries_open then perform private.fail('entries-closed'); end if;
  if private.active_member_count(g.id) >= private.limit_int('maxMembersPerGroup') then perform private.fail('group-full'); end if;

  select * into target from public.profiles p
  where p.removed_at is null and p.handle = lower(regexp_replace(btrim(coalesce(p_handle, '')), '^@+', ''));
  -- Bloqueio em qualquer direção: o mesmo erro de quem não existe (silencioso).
  if target.id is null or private.is_blocked_between(target.id) then perform private.fail('not-found'); end if;
  if target.id = u then perform private.fail('self'); end if;
  if exists (select 1 from public.group_members m where m.group_id = g.id and m.user_id = target.id and m.left_at is null) then
    perform private.fail('already-member');
  end if;
  if (private.privacy_of(target.id)).group_invites = 'friends' and not private.are_friends(target.id) then
    perform private.fail('privacy');
  end if;

  select * into existing from public.group_invitations where group_id = g.id and invitee_id = target.id for update;
  if existing.id is not null then
    if existing.expires_at > now() then perform private.fail('already-invited'); end if;
    delete from public.group_invitations where id = existing.id;
  end if;

  insert into public.group_invitations (group_id, inviter_id, invitee_id, expires_at)
  values (g.id, u, target.id, now() + make_interval(days => private.limit_int('groupInvitationDays')))
  returning id into inv;
  insert into public.notifications (user_id, kind, actor_id, group_id, invitation_id)
  values (target.id, 'group-invite', u, g.id, inv);
  return jsonb_build_object('displayName', target.display_name, 'handle', target.handle);
end;
$$;

create or replace function public.accept_group_invitation(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_user();
  inv public.group_invitations;
  g public.groups;
  block text;
  counts_from date;
begin
  perform 1 from public.profiles where id = u for update;
  select * into inv from public.group_invitations where id = p_id and invitee_id = u;
  if inv.id is null then perform private.fail('invalid'); end if;
  if inv.expires_at <= now() then perform private.fail('expired'); end if;
  select * into g from public.groups where id = inv.group_id for update;
  -- Os limites valem na hora de aceitar (5 grupos, 20 membros, entradas abertas).
  block := private.join_block(g, u);
  if block is not null then perform private.fail(block); end if;
  counts_from := private.add_member(g, u);
  return jsonb_build_object('id', g.id, 'slug', g.slug, 'countsFromWeek', counts_from);
end;
$$;

create or replace function public.decline_group_invitation(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare u uuid := private.require_user();
begin
  delete from public.group_invitations where id = p_id and invitee_id = u;
  if not found then perform private.fail('invalid'); end if;
end;
$$;

-- Notificações: o convite vem com o que a tela precisa para Aceitar/Recusar.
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
           case when g.id is null then null else jsonb_build_object('id', g.id, 'slug', g.slug, 'name', g.name) end as "group",
           case when i.id is null then null else jsonb_build_object(
             'id', i.id, 'expiresAt', i.expires_at,
             -- Por que não dá para aceitar agora (null: dá).
             'block', case when i.expires_at <= now() then 'expired' else private.join_block(g, auth.uid()) end) end as invitation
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

-- Limpeza diária: convites antigos saem junto com os avisos.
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
  delete from public.group_invitations
  where created_at < now() - make_interval(days => private.limit_int('notificationRetentionDays'));
  return n;
end;
$$;

-- ---------------------------------------------------------------------------
-- Privacidade
-- ---------------------------------------------------------------------------

create or replace function public.update_privacy(
  p_show_top boolean, p_friend_requests text, p_in_suggestions boolean, p_group_invites text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare u uuid := private.require_user();
begin
  if p_show_top is null or p_in_suggestions is null
     or p_friend_requests is null or p_friend_requests not in ('everyone', 'shared-groups')
     or p_group_invites is null or p_group_invites not in ('everyone', 'friends') then
    perform private.fail('invalid');
  end if;
  insert into public.privacy_settings (user_id, show_top_in_preview, friend_requests, in_suggestions, group_invites, updated_at)
  values (u, p_show_top, p_friend_requests, p_in_suggestions, p_group_invites, now())
  on conflict (user_id) do update set
    show_top_in_preview = excluded.show_top_in_preview, friend_requests = excluded.friend_requests,
    in_suggestions = excluded.in_suggestions, group_invites = excluded.group_invites, updated_at = now();
end;
$$;

-- Pedido de amizade: com "só quem divide um grupo", quem não divide não pede
-- (aceitar um pedido que a pessoa mandou continua valendo).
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
    if (private.privacy_of(p_to)).friend_requests = 'shared-groups' and not private.shares_active_group(p_to) then
      perform private.fail('privacy');
    end if;
    insert into public.friendships (requester_id, addressee_id) values (u, p_to);
    insert into public.notifications (user_id, kind, actor_id) values (p_to, 'friend-request', u);
  elsif f.status = 'pending' and f.requester_id = p_to then
    update public.friendships set status = 'accepted', accepted_at = now() where id = f.id;
    perform private.friend_request_answered(p_to, u);
  end if;
end;
$$;

-- Prévia pública pelo @ exato (também sem login). Além de nome, @ e avatar:
-- o que a pessoa permite (pedido e convite) e, com o interruptor ligado e sem
-- bloqueio, o #1 de cada categoria da última semana fechada.
create or replace function public.get_profile_preview(p_handle text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with p as (
    select pr.* from public.profiles pr
    where pr.removed_at is null and pr.handle = lower(regexp_replace(btrim(coalesce(p_handle, '')), '^@+', ''))
  ), s as (
    select (private.privacy_of(p.id)).* from p
  ), wk as (
    select max(w.id) as id from public.weeks w where w.status = 'closed'
  )
  select jsonb_build_object(
    'id', p.id, 'handle', p.handle, 'displayName', p.display_name,
    'avatarColor', p.avatar_color, 'avatarUrl', p.avatar_url,
    'friendRequests', s.friend_requests, 'groupInvites', s.group_invites,
    'top', case when s.show_top_in_preview and not private.is_blocked_between(p.id) then (
      select jsonb_build_object('week', to_char(wk.id, 'YYYY-MM-DD'), 'items', coalesce(jsonb_agg(jsonb_build_object(
        'category', e.category, 'name', i.name, 'artistName', i.artist_name, 'imageUrl', i.image_url, 'plays', e.plays
      ) order by array_position(array['artist', 'track', 'album'], e.category)), '[]'::jsonb))
      from wk
      left join public.user_ranking_entries e on e.user_id = p.id and e.week_id = wk.id and e.position = 1
      left join public.items i on i.id = e.item_id
      where wk.id is not null
      group by wk.id
      having count(e.item_id) > 0
    ) end
  )
  from p, s
$$;

-- ---------------------------------------------------------------------------
-- Bloquear e apagar a conta: convites e opções saem junto
-- ---------------------------------------------------------------------------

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
  delete from public.group_invitations
  where (inviter_id = u and invitee_id = p_user) or (inviter_id = p_user and invitee_id = u);
  delete from public.notifications
  where (user_id = u and actor_id = p_user) or (user_id = p_user and actor_id = u);
end;
$$;

create or replace function private.remove_account(u uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Grupos em que a pessoa é a única participante vão junto.
  delete from public.groups g
  where exists (select 1 from public.group_members m where m.group_id = g.id and m.user_id = u and m.left_at is null)
    and private.active_member_count(g.id) = 1;
  update public.group_members set role = 'member', left_at = now(), left_reason = 'account-deleted'
  where user_id = u and left_at is null;
  delete from public.friendships where u in (requester_id, addressee_id);
  delete from public.user_blocks where u in (blocker_id, blocked_id);
  delete from public.reports where reporter_id = u;
  delete from public.group_invitations where u in (inviter_id, invitee_id);
  delete from public.notifications where user_id = u or actor_id = u;
  delete from public.privacy_settings where user_id = u;
  delete from public.user_weekly_rankings where user_id = u;
  delete from public.lastfm_connections where user_id = u;
  delete from private.lastfm_sessions where user_id = u;
  delete from public.sync_state where user_id = u;
  delete from public.sync_error_details where user_id = u;
  delete from private.sync_jobs where user_id = u;
  delete from public.user_preferences where user_id = u;
  delete from public.profile_details where user_id = u;
  update public.profiles
  set handle = null, display_name = 'Usuário removido', avatar_url = null, avatar_color = '#5c5c66', removed_at = now()
  where id = u and removed_at is null;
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
    'chartClosedNotifyDays', 7,
    'groupInvitationDays', 7
  )
$$;

-- ---------------------------------------------------------------------------
-- Quem pode chamar
-- ---------------------------------------------------------------------------

revoke execute on function
  private.privacy_of(uuid),
  private.add_member(public.groups, uuid),
  public.invite_to_group(uuid, text),
  public.accept_group_invitation(uuid),
  public.decline_group_invitation(uuid),
  public.update_privacy(boolean, text, boolean, text)
from public, anon, authenticated;
grant execute on function
  public.invite_to_group(uuid, text),
  public.accept_group_invitation(uuid),
  public.decline_group_invitation(uuid),
  public.update_privacy(boolean, text, boolean, text)
to authenticated;
