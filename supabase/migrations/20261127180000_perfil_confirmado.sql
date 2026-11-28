-- Cadastro interrompido (decidido em 27/11/2026): quem saiu antes de "Seu perfil"
-- é levado ao perfil no próximo login. A marca é posta quando a pessoa salva nome e @.
alter table public.profile_details add column if not exists profile_confirmed_at timestamptz;

-- Contas que já existiam contam como concluídas.
update public.profile_details set profile_confirmed_at = coalesce(profile_confirmed_at, now());

create or replace function public.update_profile(p_display_name text, p_handle text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  u uuid := private.require_user();
  h text := lower(regexp_replace(btrim(coalesce(p_handle, '')), '^@+', ''));
  n text := btrim(coalesce(p_display_name, ''));
begin
  if char_length(n) not between 1 and private.limit_int('displayNameMax') then perform private.fail('invalid-display-name'); end if;
  if not private.is_valid_handle(h) then perform private.fail('invalid-handle'); end if;
  if exists (select 1 from public.profiles p where p.handle = h and p.id <> u) then perform private.fail('handle-taken'); end if;
  update public.profiles set display_name = n, handle = h where id = u;
  update public.profile_details set profile_confirmed_at = coalesce(profile_confirmed_at, now()) where user_id = u;
end;
$$;

-- A própria pessoa: já confirmou nome e @?
create or replace function public.profile_confirmed()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select d.profile_confirmed_at is not null from public.profile_details d where d.user_id = auth.uid()), true)
$$;

revoke all on function public.profile_confirmed() from public, anon;
grant execute on function public.profile_confirmed() to authenticated;
