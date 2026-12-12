-- Plano do tempo de carregamento (12/12/2026), etapa 2: os itens (nome, artista,
-- capa, gênero) de uma lista de IDs num pedido só, em vez de lotes de 200 IDs na URL.
-- Devolve um JSON único (o limite de 1000 linhas por resposta não corta a lista).
-- Roda com as permissões de quem chama (security invoker): vale a regra "logados"
-- de public.items, a mesma da leitura direta. Nada de acesso novo.

create or replace function public.items_by_ids(p_ids uuid[])
returns json
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(json_agg(json_build_object(
    'id', i.id, 'category', i.category, 'name', i.name,
    'artist_name', i.artist_name, 'image_url', i.image_url, 'genre', i.genre
  )), '[]'::json)
  from public.items i
  where i.id = any (p_ids);
$$;

revoke execute on function public.items_by_ids(uuid[]) from public, anon, authenticated;
grant execute on function public.items_by_ids(uuid[]) to authenticated;
