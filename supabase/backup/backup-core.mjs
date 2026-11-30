/**
 * Backup do banco (decisão B de prioridades.md): uma cópia dos dados em JSON,
 * tabela por tabela, e a volta dessa cópia. Não copia a estrutura (tabelas,
 * funções, regras): ela vem das migrações em supabase/migrations/.
 *
 * Usado por scripts/db-backup.mjs e scripts/db-restaurar.mjs (conexão direta
 * com o Postgres) e testado no PGlite (supabase/tests/backup.test.ts).
 * `query(sql, params)` devolve as linhas.
 */

/** Esquemas copiados inteiros, e as tabelas do login que vão junto. */
export const BACKUP_SCHEMAS = ["public", "private"];
export const BACKUP_AUTH_TABLES = ["users", "identities"];

/** Tabelas copiadas, em ordem de nome (auth primeiro). */
export async function backupTables(query) {
  const rows = await query(
    `select table_schema as s, table_name as t from information_schema.tables
      where table_type = 'BASE TABLE'
        and (table_schema = any($1) or (table_schema = 'auth' and table_name = any($2)))
      order by (table_schema = 'auth') desc, table_schema, table_name`,
    [BACKUP_SCHEMAS, BACKUP_AUTH_TABLES],
  );
  return rows.map((r) => `${r.s}.${r.t}`);
}

const quoteName = (name) => name.split(".").map((p) => `"${p.replaceAll('"', '""')}"`).join(".");

/** Lê todas as tabelas. Devolve o objeto que vai para o arquivo. */
export async function dumpDatabase(query, meta = {}) {
  const tables = {};
  for (const name of await backupTables(query)) {
    const [{ rows }] = await query(`select coalesce(json_agg(t), '[]'::json) as rows from ${quoteName(name)} t`);
    tables[name] = typeof rows === "string" ? JSON.parse(rows) : rows;
  }
  return { format: "univer25-backup-1", createdAt: new Date().toISOString(), ...meta, tables };
}

/** Colunas que podem receber valor (sem as geradas). */
async function writableColumns(query, name) {
  const [schema, table] = name.split(".");
  const rows = await query(
    `select a.attname as c from pg_attribute a
      join pg_class k on k.oid = a.attrelid join pg_namespace n on n.oid = k.relnamespace
     where n.nspname = $1 and k.relname = $2 and a.attnum > 0 and not a.attisdropped and a.attgenerated = ''
     order by a.attnum`,
    [schema, table],
  );
  return rows.map((r) => r.c);
}

/**
 * Volta a cópia: dentro de uma transação, apaga os dados atuais das tabelas da
 * cópia e insere os da cópia. Gatilhos e chaves estrangeiras ficam desligados
 * durante a volta (session_replication_role = replica), para a ordem não importar
 * e para o cadastro não recriar perfis. Tabela que não existe mais no banco: erro.
 */
export async function restoreDatabase(query, backup) {
  if (backup?.format !== "univer25-backup-1") throw new Error("Arquivo não é um backup do UNIVER25.");
  const existing = new Set(await backupTables(query));
  const names = Object.keys(backup.tables);
  const missing = names.filter((n) => !existing.has(n));
  if (missing.length) throw new Error(`Tabelas da cópia que não existem no banco: ${missing.join(", ")}`);

  const counts = {};
  await query("begin");
  try {
    await query("set local session_replication_role = replica");
    for (const name of names) await query(`delete from ${quoteName(name)}`);
    for (const name of names) {
      const rows = backup.tables[name];
      counts[name] = rows.length;
      if (!rows.length) continue;
      const cols = await writableColumns(query, name);
      const list = cols.map((c) => quoteName(c)).join(", ");
      await query(
        `insert into ${quoteName(name)} (${list}) overriding system value
         select ${list} from json_populate_recordset(null::${quoteName(name)}, $1::json)`,
        [JSON.stringify(rows)],
      );
      // Contadores (serial e identity) continuam depois do maior valor.
      for (const c of cols) {
        const [{ seq }] = await query("select pg_get_serial_sequence($1, $2) as seq", [quoteName(name), c]);
        if (seq) await query(`select setval($1, greatest(coalesce((select max(${quoteName(c)}) from ${quoteName(name)}), 0), 1))`, [seq]);
      }
    }
    await query("commit");
  } catch (e) {
    await query("rollback");
    throw e;
  }
  return counts;
}
