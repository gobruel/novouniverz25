-- UNIVER25 — limite por pessoa do /api/playlist (revisão de 10/12/2026).
-- Cada pedido cria ou renova uma playlist pela conta do app no Spotify; sem
-- limite, alguém logado poderia gastar a cota do Spotify e funções da Vercel.
-- Também evita o clique duplo que criava a playlist em dobro na primeira vez.
-- Mesmo jeito do claim_sync_wake: o banco grava o último pedido aceito.

create table private.playlist_requests (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  last_at timestamptz not null
);
alter table private.playlist_requests enable row level security;

-- true = pode pedir agora (e grava o horário); false = pediu há pouco.
create or replace function public.claim_playlist_request(p_user uuid, p_interval_seconds int default 10)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  accepted boolean;
begin
  insert into private.playlist_requests as r (user_id, last_at)
  values (p_user, now())
  on conflict (user_id) do update set last_at = now()
    where r.last_at <= now() - make_interval(secs => p_interval_seconds)
  returning true into accepted;
  return coalesce(accepted, false);
end;
$$;

revoke execute on function public.claim_playlist_request(uuid, int) from public, anon, authenticated;
grant execute on function public.claim_playlist_request(uuid, int) to service_role;
