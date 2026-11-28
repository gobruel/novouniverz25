-- UNIVER25 — Fase 3, lote B: fatias 5 (reações e comentários no item), 6 (posts do Feed) e 7 (atividade)
-- Regras: docs/regras-do-univer25.md › Social da Fase 3 › Reações e comentários e Feed do grupo.
--
-- Só membros ativos leem e escrevem. Nada é lido direto das tabelas: as funções
-- conferem a participação e juntam nome, @ e avatar de quem escreveu (ex-membros
-- e contas apagadas continuam aparecendo nas contribuições antigas).
-- Bloqueio: comentários e posts entre as duas pessoas ficam ocultos para elas.
-- Atividade: gravada pelo banco (entrou, saiu, chart fechado, comentário); começa vazia.

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------

create table public.item_comments (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  week_id date not null,
  category text not null check (category in ('artist', 'track', 'album')),
  item_id uuid not null references public.items (id),
  author_id uuid not null references public.profiles (id),
  body text not null check (char_length(body) between 1 and 280),
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
create index item_comments_item on public.item_comments (group_id, week_id, category, item_id, created_at);

create table public.item_reactions (
  group_id uuid not null references public.groups (id) on delete cascade,
  week_id date not null,
  category text not null check (category in ('artist', 'track', 'album')),
  item_id uuid not null references public.items (id),
  user_id uuid not null references public.profiles (id),
  emoji text not null,
  created_at timestamptz not null default now(),
  primary key (group_id, week_id, category, item_id, user_id, emoji)
);

create table public.group_posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  author_id uuid not null references public.profiles (id),
  body text not null check (char_length(body) between 1 and 500),
  -- Anexo opcional: um item de uma semana do chart OU um link do Spotify.
  attach_kind text check (attach_kind in ('item', 'spotify')),
  attach_week date,
  attach_category text check (attach_category in ('artist', 'track', 'album')),
  attach_item uuid references public.items (id),
  spotify_url text check (spotify_url ~ '^https://open\.spotify\.com/(track|album|artist|playlist)/[A-Za-z0-9]+$'),
  spotify_title text check (char_length(spotify_title) <= 200),
  spotify_image text check (spotify_image ~ '^https://'),
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  check (
    (attach_kind is null and attach_item is null and spotify_url is null)
    or (attach_kind = 'item' and attach_week is not null and attach_category is not null and attach_item is not null and spotify_url is null)
    or (attach_kind = 'spotify' and spotify_url is not null and attach_item is null)
  )
);
create index group_posts_recent on public.group_posts (group_id, created_at desc);

create table public.post_reactions (
  post_id uuid not null references public.group_posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id),
  emoji text not null,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id, emoji)
);

create table public.group_events (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  kind text not null check (kind in ('member-joined', 'member-left', 'chart-closed', 'item-comment')),
  actor_id uuid references public.profiles (id),
  -- Saída: 'left', 'removed' ou 'account-deleted'.
  detail text,
  week_id date,
  category text,
  item_id uuid references public.items (id),
  comment_id uuid references public.item_comments (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index group_events_recent on public.group_events (group_id, created_at desc);
create unique index group_events_chart_once on public.group_events (group_id, week_id) where kind = 'chart-closed';

alter table public.item_comments enable row level security;
alter table public.item_reactions enable row level security;
alter table public.group_posts enable row level security;
alter table public.post_reactions enable row level security;
alter table public.group_events enable row level security;
-- Sem permissão nem política para o navegador: tudo pelas funções abaixo.

-- Menção: o aviso leva ao comentário (semana do chart) ou ao post (Feed).
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('friend-request', 'friend-accepted', 'chart-closed', 'group-invite', 'mention'));
alter table public.notifications add column post_id uuid references public.group_posts (id) on delete cascade;
alter table public.notifications add column comment_id uuid references public.item_comments (id) on delete cascade;

-- ---------------------------------------------------------------------------
-- Apoio
-- ---------------------------------------------------------------------------

-- Os 8 emojis (mesma lista de src/data/reactions.ts; um teste confere).
create or replace function private.reaction_emojis()
returns text[]
language sql
immutable
set search_path = ''
as $$ select array['🔥', '🏆', '💋', '🪩', '😂', '🤔', '😭', '🥱'] $$;

create or replace function private.require_member(g uuid)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare u uuid := private.require_user();
begin
  if not private.is_group_member(g) then perform private.fail('not-member'); end if;
  return u;
end;
$$;

-- Texto limpo e dentro do limite.
create or replace function private.clean_body(body text, max int)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare b text := btrim(coalesce(body, ''));
begin
  if b = '' then perform private.fail('empty'); end if;
  if char_length(b) > max then perform private.fail('too-long'); end if;
  return b;
end;
$$;

-- Nome, @ e avatar de quem escreveu (conta apagada: "Usuário removido").
create or replace function private.person_json(u uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('id', p.id, 'handle', p.handle, 'displayName', p.display_name,
                            'avatarColor', p.avatar_color, 'avatarUrl', p.avatar_url, 'removed', p.removed_at is not null)
  from public.profiles p where p.id = u
$$;

create or replace function private.item_json(i uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('id', it.id, 'name', it.name, 'artistName', it.artist_name, 'imageUrl', it.image_url)
  from public.items it where it.id = i
$$;

-- @menção: avisa membros ativos citados (não quem escreveu, nem com bloqueio entre os dois).
create or replace function private.notify_mentions(p_group uuid, p_body text, p_week date, p_post uuid, p_comment uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, kind, actor_id, group_id, week_id, post_id, comment_id)
  select distinct p.id, 'mention', auth.uid(), p_group, p_week, p_post, p_comment
  from regexp_matches(lower(p_body), '@([a-z0-9._]{3,20})', 'g') as h
  join public.profiles p on p.handle = h[1] and p.removed_at is null
  join public.group_members m on m.group_id = p_group and m.user_id = p.id and m.left_at is null
  where p.id <> auth.uid() and not private.is_blocked_between(p.id)
$$;

-- Reações agrupadas por emoji, na ordem da lista, com "mine" de quem olha.
create or replace function private.reactions_json(users uuid[], emojis text[])
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('emoji', e, 'count', c, 'mine', mine)
                            order by array_position(private.reaction_emojis(), e)), '[]'::jsonb)
  from (
    select x.e, count(*)::int as c, bool_or(x.u = auth.uid()) as mine
    from unnest(users, emojis) as x(u, e)
    group by x.e
  ) r
$$;

-- ---------------------------------------------------------------------------
-- Item do chart: comentários e reações (fatia 5)
-- ---------------------------------------------------------------------------

create or replace function public.add_item_comment(p_group uuid, p_week date, p_category text, p_item uuid, p_body text)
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
  insert into public.item_comments (group_id, week_id, category, item_id, author_id, body)
  values (p_group, p_week, p_category, p_item, u, b) returning item_comments.id into new_id;
  insert into public.group_events (group_id, kind, actor_id, week_id, category, item_id, comment_id)
  values (p_group, 'item-comment', u, p_week, p_category, p_item, new_id);
  perform private.notify_mentions(p_group, b, p_week, null, new_id);
  return new_id;
end;
$$;

-- Só o autor edita (e só enquanto é membro). Menções novas na edição não avisam.
create or replace function public.edit_item_comment(p_id uuid, p_body text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.item_comments;
  b text;
begin
  select * into c from public.item_comments where id = p_id;
  if c.id is null or c.author_id <> private.require_member(c.group_id) then perform private.fail('not-allowed'); end if;
  b := private.clean_body(p_body, private.limit_int('commentMax'));
  update public.item_comments set body = b, edited_at = now() where id = p_id;
end;
$$;

-- O autor apaga o seu; o administrador apaga qualquer um.
create or replace function public.delete_item_comment(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare c public.item_comments;
begin
  select * into c from public.item_comments where id = p_id;
  if c.id is null or (c.author_id <> private.require_member(c.group_id) and not private.is_group_admin(c.group_id)) then
    perform private.fail('not-allowed');
  end if;
  delete from public.item_comments where id = p_id;
end;
$$;

-- Liga ou desliga uma reação; devolve true se ficou ligada.
create or replace function public.toggle_item_reaction(p_group uuid, p_week date, p_category text, p_item uuid, p_emoji text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare u uuid := private.require_member(p_group);
begin
  if p_emoji is null or not (p_emoji = any (private.reaction_emojis())) then perform private.fail('invalid-emoji'); end if;
  delete from public.item_reactions
  where group_id = p_group and week_id = p_week and category = p_category and item_id = p_item and user_id = u and emoji = p_emoji;
  if found then return false; end if;
  if not exists (select 1 from public.items i where i.id = p_item and i.category = p_category) then perform private.fail('invalid'); end if;
  insert into public.item_reactions (group_id, week_id, category, item_id, user_id, emoji)
  values (p_group, p_week, p_category, p_item, u, p_emoji);
  return true;
end;
$$;

-- Contagem por item numa semana e categoria (o balão de cada linha do chart).
create or replace function public.week_interaction_counts(p_group uuid, p_week date, p_category text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_member(p_group);
  return (
    select coalesce(jsonb_object_agg(item_id, jsonb_build_object('comments', comments, 'reactions', reactions)), '{}'::jsonb)
    from (
      select k.item_id,
             (select count(*) from public.item_comments c
              where c.group_id = p_group and c.week_id = p_week and c.category = p_category and c.item_id = k.item_id
                and not private.is_blocked_between(c.author_id))::int as comments,
             (select count(*) from public.item_reactions r
              where r.group_id = p_group and r.week_id = p_week and r.category = p_category and r.item_id = k.item_id)::int as reactions
      from (
        select c.item_id from public.item_comments c where c.group_id = p_group and c.week_id = p_week and c.category = p_category
        union
        select r.item_id from public.item_reactions r where r.group_id = p_group and r.week_id = p_week and r.category = p_category
      ) k
    ) x
  );
end;
$$;

-- Reações e comentários de um item (o painel "Interação").
create or replace function public.item_interaction(p_group uuid, p_week date, p_category text, p_item uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_member(p_group);
  return jsonb_build_object(
    'reactions', (
      select private.reactions_json(coalesce(array_agg(r.user_id), '{}'), coalesce(array_agg(r.emoji), '{}'))
      from public.item_reactions r
      where r.group_id = p_group and r.week_id = p_week and r.category = p_category and r.item_id = p_item
    ),
    'comments', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'body', c.body, 'createdAt', c.created_at, 'editedAt', c.edited_at,
                                          'author', private.person_json(c.author_id)) order by c.created_at)
      from public.item_comments c
      where c.group_id = p_group and c.week_id = p_week and c.category = p_category and c.item_id = p_item
        and not private.is_blocked_between(c.author_id)
    ), '[]'::jsonb)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Feed: posts (fatia 6)
-- ---------------------------------------------------------------------------

-- Anexo: null, {"kind":"item","week":"AAAA-MM-DD","category":"...","itemId":"..."}
-- ou {"kind":"spotify","url":"https://open.spotify.com/..."} (só faixa, álbum, artista, playlist).
create or replace function public.create_post(p_group uuid, p_body text, p_attachment jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_member(p_group);
  b text := private.clean_body(p_body, private.limit_int('postMax'));
  k text := p_attachment ->> 'kind';
  m text[];
  new_id uuid;
begin
  if k is null then
    insert into public.group_posts (group_id, author_id, body) values (p_group, u, b) returning group_posts.id into new_id;
  elsif k = 'item' then
    if not exists (select 1 from public.items i where i.id = (p_attachment ->> 'itemId')::uuid and i.category = p_attachment ->> 'category') then
      perform private.fail('invalid-attachment');
    end if;
    insert into public.group_posts (group_id, author_id, body, attach_kind, attach_week, attach_category, attach_item)
    values (p_group, u, b, 'item', (p_attachment ->> 'week')::date, p_attachment ->> 'category', (p_attachment ->> 'itemId')::uuid)
    returning group_posts.id into new_id;
  elsif k = 'spotify' then
    m := regexp_match(btrim(coalesce(p_attachment ->> 'url', '')),
                      '^https://open\.spotify\.com/(?:intl-[a-z]{2}(?:-[a-z]{2})?/)?(track|album|artist|playlist)/([A-Za-z0-9]{10,40})(?:[?#].*)?$');
    if m is null then perform private.fail('invalid-spotify'); end if;
    insert into public.group_posts (group_id, author_id, body, attach_kind, spotify_url)
    values (p_group, u, b, 'spotify', 'https://open.spotify.com/' || m[1] || '/' || m[2])
    returning group_posts.id into new_id;
  else
    perform private.fail('invalid-attachment');
  end if;
  perform private.notify_mentions(p_group, b, null, new_id, null);
  return new_id;
end;
$$;

create or replace function public.edit_post(p_id uuid, p_body text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.group_posts;
  b text;
begin
  select * into p from public.group_posts where id = p_id;
  if p.id is null or p.author_id <> private.require_member(p.group_id) then perform private.fail('not-allowed'); end if;
  b := private.clean_body(p_body, private.limit_int('postMax'));
  update public.group_posts set body = b, edited_at = now() where id = p_id;
end;
$$;

create or replace function public.delete_post(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare p public.group_posts;
begin
  select * into p from public.group_posts where id = p_id;
  if p.id is null or (p.author_id <> private.require_member(p.group_id) and not private.is_group_admin(p.group_id)) then
    perform private.fail('not-allowed');
  end if;
  delete from public.group_posts where id = p_id;
end;
$$;

create or replace function public.toggle_post_reaction(p_post uuid, p_emoji text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  g uuid := (select group_id from public.group_posts where id = p_post);
  u uuid;
begin
  if g is null then perform private.fail('not-member'); end if;
  u := private.require_member(g);
  if p_emoji is null or not (p_emoji = any (private.reaction_emojis())) then perform private.fail('invalid-emoji'); end if;
  delete from public.post_reactions where post_id = p_post and user_id = u and emoji = p_emoji;
  if found then return false; end if;
  insert into public.post_reactions (post_id, user_id, emoji) values (p_post, u, p_emoji);
  return true;
end;
$$;

-- Título e capa do oEmbed do Spotify, gravados uma vez pelo servidor (/api/feed/spotify).
create or replace function public.set_post_spotify_meta(p_post uuid, p_title text, p_image text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.group_posts
  set spotify_title = left(nullif(btrim(coalesce(p_title, '')), ''), 200),
      spotify_image = case when p_image ~ '^https://[a-z0-9.-]+\.(scdn\.co|spotifycdn\.com)/' then p_image end
  where id = p_post and attach_kind = 'spotify'
$$;

-- Posts do grupo, mais novos primeiro (p_before: carregar mais).
create or replace function public.group_feed(p_group uuid, p_before timestamptz default null, p_limit int default 20)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_member(p_group);
  return coalesce((
    select jsonb_agg(x.j order by x.created_at desc)
    from (
      select p.created_at, jsonb_build_object(
        'id', p.id, 'body', p.body, 'createdAt', p.created_at, 'editedAt', p.edited_at,
        'author', private.person_json(p.author_id),
        'attachment', case p.attach_kind
          when 'item' then jsonb_build_object('kind', 'item', 'week', to_char(p.attach_week, 'YYYY-MM-DD'),
                                              'category', p.attach_category, 'item', private.item_json(p.attach_item))
          when 'spotify' then jsonb_build_object('kind', 'spotify', 'url', p.spotify_url, 'title', p.spotify_title, 'imageUrl', p.spotify_image)
        end,
        'reactions', (select private.reactions_json(coalesce(array_agg(r.user_id), '{}'), coalesce(array_agg(r.emoji), '{}'))
                      from public.post_reactions r where r.post_id = p.id)
      ) as j
      from public.group_posts p
      where p.group_id = p_group
        and (p_before is null or p.created_at < p_before)
        and not private.is_blocked_between(p.author_id)
      order by p.created_at desc
      limit least(greatest(coalesce(p_limit, 20), 1), 50)
    ) x
  ), '[]'::jsonb);
end;
$$;

-- ---------------------------------------------------------------------------
-- Feed: atividade (fatia 7)
-- ---------------------------------------------------------------------------

-- Entrou e saiu (a criação do grupo não conta como "entrou").
create or replace function private.member_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and new.role = 'member' then
    insert into public.group_events (group_id, kind, actor_id) values (new.group_id, 'member-joined', new.user_id);
  elsif tg_op = 'UPDATE' and old.left_at is null and new.left_at is not null then
    insert into public.group_events (group_id, kind, actor_id, detail) values (new.group_id, 'member-left', new.user_id, new.left_reason);
  end if;
  return new;
end;
$$;

create trigger group_members_event
  after insert or update of left_at on public.group_members
  for each row execute function private.member_event();

-- Chart fechado: o aviso e a atividade nascem juntos (só semanas recentes).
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
end;
$$;

create or replace function public.group_activity(p_group uuid, p_limit int default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_member(p_group);
  return coalesce((
    select jsonb_agg(x.j order by x.created_at desc)
    from (
      select e.created_at, jsonb_build_object(
        'id', e.id, 'kind', e.kind, 'createdAt', e.created_at, 'detail', e.detail,
        'week', to_char(e.week_id, 'YYYY-MM-DD'), 'category', e.category,
        'actor', case when e.actor_id is null then null else private.person_json(e.actor_id) end,
        'item', case when e.item_id is null then null else private.item_json(e.item_id) end,
        'comment', (select left(c.body, 120) from public.item_comments c where c.id = e.comment_id)
      ) as j
      from public.group_events e
      where e.group_id = p_group
        and (e.actor_id is null or not private.is_blocked_between(e.actor_id))
      order by e.created_at desc
      limit least(greatest(coalesce(p_limit, 30), 1), private.limit_int('activityShown'))
    ) x
  ), '[]'::jsonb);
end;
$$;

-- Notificações: a menção traz o item (comentário) para a tela montar o texto e o link.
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

-- ---------------------------------------------------------------------------
-- Denunciar comentário ou post (mesmos motivos e limites de report_user)
-- ---------------------------------------------------------------------------

create or replace function public.report_content(p_kind text, p_id uuid, p_reason text, p_details text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_user();
  d text := nullif(btrim(coalesce(p_details, '')), '');
  g uuid;
  author uuid;
begin
  if p_kind = 'comment' then select group_id, author_id into g, author from public.item_comments where id = p_id;
  elsif p_kind = 'post' then select group_id, author_id into g, author from public.group_posts where id = p_id;
  end if;
  if g is null or not private.is_group_member(g) or author = u then perform private.fail('invalid'); end if;
  if p_reason is null or p_reason not in ('spam', 'offensive', 'impersonation', 'inappropriate', 'other') then
    perform private.fail('invalid-reason');
  end if;
  if char_length(d) > private.limit_int('reportDetailsMax') then perform private.fail('too-long'); end if;
  if (select count(*) from public.reports r where r.reporter_id = u and r.created_at > now() - interval '1 day')
     >= private.limit_int('reportsPerDay') then
    perform private.fail('too-many');
  end if;
  insert into public.reports (reporter_id, target_kind, target_user_id, target_id, reason, details)
  values (u, p_kind, author, p_id, p_reason, d);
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
    'groupInvitationDays', 7,
    'commentMax', 280,
    'postMax', 500,
    'activityShown', 30
  )
$$;

-- ---------------------------------------------------------------------------
-- Quem pode chamar
-- ---------------------------------------------------------------------------

revoke execute on function
  private.reaction_emojis(),
  private.require_member(uuid),
  private.clean_body(text, int),
  private.person_json(uuid),
  private.item_json(uuid),
  private.notify_mentions(uuid, text, date, uuid, uuid),
  private.reactions_json(uuid[], text[]),
  private.member_event(),
  public.add_item_comment(uuid, date, text, uuid, text),
  public.edit_item_comment(uuid, text),
  public.delete_item_comment(uuid),
  public.toggle_item_reaction(uuid, date, text, uuid, text),
  public.week_interaction_counts(uuid, date, text),
  public.item_interaction(uuid, date, text, uuid),
  public.create_post(uuid, text, jsonb),
  public.edit_post(uuid, text),
  public.delete_post(uuid),
  public.toggle_post_reaction(uuid, text),
  public.set_post_spotify_meta(uuid, text, text),
  public.group_feed(uuid, timestamptz, int),
  public.group_activity(uuid, int),
  public.report_content(text, uuid, text, text)
from public, anon, authenticated;
grant execute on function
  public.add_item_comment(uuid, date, text, uuid, text),
  public.edit_item_comment(uuid, text),
  public.delete_item_comment(uuid),
  public.toggle_item_reaction(uuid, date, text, uuid, text),
  public.week_interaction_counts(uuid, date, text),
  public.item_interaction(uuid, date, text, uuid),
  public.create_post(uuid, text, jsonb),
  public.edit_post(uuid, text),
  public.delete_post(uuid),
  public.toggle_post_reaction(uuid, text),
  public.group_feed(uuid, timestamptz, int),
  public.group_activity(uuid, int),
  public.report_content(text, uuid, text, text)
to authenticated;
grant execute on function public.set_post_spotify_meta(uuid, text, text) to service_role;
