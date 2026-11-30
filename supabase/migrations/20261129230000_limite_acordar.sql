-- UNIVER25 — limite por pessoa do /api/sync/acordar (lote L1 de segurança).
-- O botão "Tentar novamente" acorda a fila; sem limite, alguém logado poderia
-- chamar a rota sem parar e gastar funções da Vercel e pedidos ao Last.fm.
-- O banco grava o último pedido aceito de cada pessoa e só aceita outro depois
-- do intervalo (segundos). A rotina continua idempotente; o limite só evita abuso.

create table private.sync_wake_requests (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  last_at timestamptz not null
);

-- true = pode acordar agora (e grava o horário); false = pediu há pouco.
create or replace function public.claim_sync_wake(p_user uuid, p_interval_seconds int default 60)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  accepted boolean;
begin
  insert into private.sync_wake_requests as w (user_id, last_at)
  values (p_user, now())
  on conflict (user_id) do update set last_at = now()
    where w.last_at <= now() - make_interval(secs => p_interval_seconds)
  returning true into accepted;
  return coalesce(accepted, false);
end;
$$;

revoke execute on function public.claim_sync_wake(uuid, int) from public, anon, authenticated;
grant execute on function public.claim_sync_wake(uuid, int) to service_role;
