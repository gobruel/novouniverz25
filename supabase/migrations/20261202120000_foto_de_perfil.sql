-- Foto de perfil enviada pela pessoa (02/12/2026).
-- Bucket público "avatares": leitura aberta (a foto aparece para quem vê o perfil),
-- escrita só na própria pasta (<id da conta>/arquivo). Até 1 MB, só imagem.
-- A imagem chega já recortada e reduzida pelo navegador (512 px, WebP ou JPEG).

-- Só onde existe o Storage do Supabase (os testes locais rodam num Postgres sem ele).
do $do$
begin
  if to_regclass('storage.buckets') is null then return; end if;
  execute 'insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (''avatares'', ''avatares'', true, 1048576, array[''image/webp'', ''image/jpeg'', ''image/png''])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types';
  execute 'drop policy if exists "avatares: enviar na própria pasta" on storage.objects';
  execute 'create policy "avatares: enviar na própria pasta" on storage.objects
  for insert to authenticated
  with check (bucket_id = ''avatares'' and (storage.foldername(name))[1] = (select auth.uid())::text)';
  execute 'drop policy if exists "avatares: trocar na própria pasta" on storage.objects';
  execute 'create policy "avatares: trocar na própria pasta" on storage.objects
  for update to authenticated
  using (bucket_id = ''avatares'' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = ''avatares'' and (storage.foldername(name))[1] = (select auth.uid())::text)';
  execute 'drop policy if exists "avatares: apagar na própria pasta" on storage.objects';
  execute 'create policy "avatares: apagar na própria pasta" on storage.objects
  for delete to authenticated
  using (bucket_id = ''avatares'' and (storage.foldername(name))[1] = (select auth.uid())::text)';
  execute 'drop policy if exists "avatares: listar a própria pasta" on storage.objects';
  execute 'create policy "avatares: listar a própria pasta" on storage.objects
  for select to authenticated
  using (bucket_id = ''avatares'' and (storage.foldername(name))[1] = (select auth.uid())::text)';
end
$do$;

-- Grava a foto enviada no perfil. Só aceita o endereço público da própria pasta
-- deste bucket (ninguém aponta a foto para outro site ou para a pasta de outra pessoa).
create or replace function public.set_uploaded_avatar(p_url text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_user();
begin
  if p_url is null
     or char_length(p_url) > 500
     or p_url !~ ('^https://[a-z0-9-]+\.supabase\.co/storage/v1/object/public/avatares/' || u::text || '/[A-Za-z0-9._-]+$')
  then
    perform private.fail('invalid-avatar');
  end if;
  update public.profiles set avatar_url = p_url where id = u;
end;
$$;

revoke all on function public.set_uploaded_avatar(text) from public, anon;
grant execute on function public.set_uploaded_avatar(text) to authenticated;
