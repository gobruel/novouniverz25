/**
 * npm run db:backup: cópia dos dados do banco num arquivo JSON em backups/
 * (fora do Git), com a data no nome. Rodar antes de cada migração em produção
 * (decisão B, prioridades.md). Precisa de SUPABASE_DB_URL no .env.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";
import { dumpDatabase } from "../supabase/backup/backup-core.mjs";

const url = process.env.SUPABASE_DB_URL;
if (!url) {
  console.error("Falta SUPABASE_DB_URL no .env (Supabase › Connect › Session pooler, com a senha do banco).");
  process.exit(1);
}
const project = new URL(url).username.split(".")[1] ?? new URL(url).hostname;
const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  const backup = await dumpDatabase(async (sql, params) => (await client.query(sql, params)).rows, { project });
  const dir = join("backups", project);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `${backup.createdAt.replace(/[:.]/g, "-")}.json`);
  writeFileSync(file, JSON.stringify(backup));
  const rows = Object.values(backup.tables).reduce((n, t) => n + t.length, 0);
  console.log(`Backup salvo: ${file} (${Object.keys(backup.tables).length} tabelas, ${rows} linhas).`);
} finally {
  await client.end();
}
