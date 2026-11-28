/**
 * Banco de teste em memória (PGlite: Postgres dentro do Node, sem Docker).
 * Imita o que o Supabase já traz pronto (papéis anon/authenticated/service_role,
 * auth.users e auth.uid()) e aplica as mesmas migrações de supabase/migrations/.
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const MIGRATIONS = join(dirname(fileURLToPath(import.meta.url)), "..", "migrations");

/** O mínimo do Supabase de que as migrações dependem. */
const SUPABASE_BASE = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;

  create schema auth;
  grant usage on schema auth to anon, authenticated, service_role;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_user_meta_data jsonb,
    created_at timestamptz default now()
  );
  -- Igual ao do Supabase: lê o "sub" do token da sessão.
  create function auth.uid() returns uuid language sql stable as $$
    select coalesce(
      nullif(current_setting('request.jwt.claim.sub', true), ''),
      (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
    )::uuid
  $$;
  grant execute on function auth.uid() to anon, authenticated, service_role;

  -- Projetos antigos do Supabase davam tudo nas tabelas novas a anon e authenticated;
  -- as migrações tiram. O service_role (servidor) recebe o que precisa nas migrações
  -- (os projetos novos não dão nada automático a ele).
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`;

export type Who = { id: string } | "anon";

export interface TestDb {
  pg: PGlite;
  /** Roda como o papel do navegador: logado (authenticated) ou visitante (anon). */
  as<T = Record<string, unknown>>(who: Who, sql: string, params?: unknown[]): Promise<T[]>;
  /** Roda como o servidor (chave de serviço: service_role, sem regras de acesso). */
  admin<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  /** Cria uma conta como o cadastro do Supabase faz; devolve o id. */
  signUp(email: string, opts?: { ageConfirmed?: boolean }): Promise<string>;
  /** Apaga o login como o Auth do Supabase faz (auth.admin.deleteUser). */
  deleteAuthUser(id: string): Promise<void>;
}

export function migrationFiles(): string[] {
  return readdirSync(MIGRATIONS)
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((f) => join(MIGRATIONS, f));
}

/**
 * Banco com as migrações aplicadas, criado uma vez por arquivo de teste.
 * Cada teste recebe uma cópia (clone), em vez de aplicar tudo de novo.
 */
let template: Promise<PGlite> | null = null;
function migratedTemplate(): Promise<PGlite> {
  template ??= (async () => {
    const pg = new PGlite();
    await pg.exec(SUPABASE_BASE);
    for (const file of migrationFiles()) await pg.exec(readFileSync(file, "utf8"));
    return pg;
  })();
  return template;
}

export async function createTestDb(): Promise<TestDb> {
  const pg = (await (await migratedTemplate()).clone()) as PGlite;

  async function as<T>(who: Who, sql: string, params: unknown[] = []): Promise<T[]> {
    await pg.exec(
      who === "anon"
        ? "set role anon; select set_config('request.jwt.claim.sub', '', false);"
        : `set role authenticated; select set_config('request.jwt.claim.sub', '${who.id}', false);`,
    );
    try {
      return (await pg.query<T>(sql, params)).rows;
    } finally {
      await pg.exec("reset role; select set_config('request.jwt.claim.sub', '', false);");
    }
  }

  async function admin<T>(sql: string, params: unknown[] = []): Promise<T[]> {
    await pg.exec("set role service_role;");
    try {
      return (await pg.query<T>(sql, params)).rows;
    } finally {
      await pg.exec("reset role;");
    }
  }

  async function signUp(email: string, opts: { ageConfirmed?: boolean } = {}) {
    const meta = JSON.stringify({ age_confirmed: opts.ageConfirmed ?? true });
    // Como o Auth do Supabase (fora das regras do app): direto em auth.users.
    const rows = (await pg.query<{ id: string }>("insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id", [email, meta])).rows;
    return rows[0].id;
  }

  async function deleteAuthUser(id: string) {
    await pg.query("delete from auth.users where id = $1", [id]);
  }

  return { pg, as, admin, signUp, deleteAuthUser };
}
