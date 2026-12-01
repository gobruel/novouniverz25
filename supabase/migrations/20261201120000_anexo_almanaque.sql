-- Feed: anexo "item do almanaque" (decidido em 01/12/2026).
-- Guarda só o recorde, a categoria e o item; o número do recorde é calculado
-- na tela a partir dos charts fechados (sempre atualizado).
-- {"kind":"almanac","record":"reinado","category":"artist","itemId":"..."}

alter table public.group_posts
  add column attach_record text check (attach_record in ('semanas-no-topo', 'reinado', 'estreias', 'all-kill', 'semanas-no-chart'));

alter table public.group_posts drop constraint if exists group_posts_attach_kind_check;
alter table public.group_posts add constraint group_posts_attach_kind_check check (attach_kind in ('item', 'spotify', 'almanac'));

-- A checagem do anexo (criada sem nome: group_posts_check) ganha o caso do almanaque.
alter table public.group_posts drop constraint group_posts_check;

alter table public.group_posts add constraint group_posts_attachment_shape check (
  (attach_kind is null and attach_item is null and spotify_url is null and attach_record is null)
  or (attach_kind = 'item' and attach_week is not null and attach_category is not null and attach_item is not null and spotify_url is null and attach_record is null)
  or (attach_kind = 'spotify' and spotify_url is not null and attach_item is null and attach_record is null)
  or (attach_kind = 'almanac' and attach_record is not null and attach_category is not null and attach_item is not null and spotify_url is null)
);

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
  elsif k = 'almanac' then
    if coalesce(p_attachment ->> 'record', '') not in ('semanas-no-topo', 'reinado', 'estreias', 'all-kill', 'semanas-no-chart')
       or not exists (select 1 from public.items i where i.id = (p_attachment ->> 'itemId')::uuid and i.category = p_attachment ->> 'category') then
      perform private.fail('invalid-attachment');
    end if;
    insert into public.group_posts (group_id, author_id, body, attach_kind, attach_record, attach_category, attach_item)
    values (p_group, u, b, 'almanac', p_attachment ->> 'record', p_attachment ->> 'category', (p_attachment ->> 'itemId')::uuid)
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
          when 'almanac' then jsonb_build_object('kind', 'almanac', 'record', p.attach_record,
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
