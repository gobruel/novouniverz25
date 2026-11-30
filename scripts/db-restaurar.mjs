/**
 * npm run db:restaurar -- <arquivo> <ref do projeto>: volta uma cópia de
 * npm run db:backup. APAGA os dados atuais das tabelas da cópia e põe os da
 * cópia no lugar. O ref tem que ser o do projeto em SUPABASE_DB_URL (proteção
 * contra restaurar no banco errado). A estrutura vem das migrações: o banco
 * precisa estar com as mesmas migrações da época da cópia.
 */
import { readFileSync } from "node:fs";
import pg from "pg";
import { restoreDatabase } from "../supabase/backup/backup-core.mjs";

const [file, ref] = process.argv.slice(2);
const url = process.env.SUPABASE_DB_URL;
if (!file || !ref || !url) {
  console.error("Uso: npm run db:restaurar -- <arquivo do backup> <ref do projeto>  (com SUPABASE_DB_URL no .env)");
  process.exit(1);
}
const project = new URL(url).username.split(".")[1] ?? new URL(url).hostname;
if (project !== ref) {
  console.error(`O ref digitado (${ref}) não é o do banco em SUPABASE_DB_URL (${project}). Nada foi feito.`);
  process.exit(1);
}
const backup = JSON.parse(readFileSync(file, "utf8"));
const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  const counts = await restoreDatabase(async (sql, params) => (await client.query(sql, params)).rows, backup);
  const rows = Object.values(counts).reduce((n, c) => n + c, 0);
  console.log(`Cópia de ${backup.createdAt} restaurada em ${project}: ${Object.keys(counts).length} tabelas, ${rows} linhas.`);
} finally {
  await client.end();
}
