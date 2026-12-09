-- Sino em tempo real (decidido em 09/12/2026).
-- O navegador escuta as notificações novas da própria pessoa pelo Supabase Realtime.
-- O Realtime respeita a política "só o dono" (select com user_id = auth.uid()),
-- então cada pessoa só recebe os próprios avisos. O conteúdo continua vindo de
-- list_notifications; o evento só avisa que há algo novo.
-- Fora do Supabase (testes do banco), a publicação não existe e nada muda.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
    ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end;
$$;
