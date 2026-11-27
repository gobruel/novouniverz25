-- UNIVER25 — o servidor também executa as funções de apoio (schema private),
-- usadas pelas regras das tabelas (ex.: o @ válido e os limites).

grant execute on all functions in schema private to service_role;
alter default privileges in schema private grant execute on functions to service_role;
