-- UNIVER25 — permissões do servidor (chave de serviço)
-- Os projetos novos do Supabase não dão acesso automático às tabelas novas.
-- O servidor (rankings, charts, sincronização, semente do teste) precisa de tudo.
-- O navegador continua só com a leitura de 20261127120100_regras_de_acesso.sql.

grant usage on schema public, private to service_role;
grant all on all tables in schema public to service_role;
grant all on all tables in schema private to service_role;
grant usage, select on all sequences in schema public to service_role;
grant usage, select on all sequences in schema private to service_role;
grant execute on all functions in schema public to service_role;

alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema private grant all on tables to service_role;
