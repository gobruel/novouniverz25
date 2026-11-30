/** Backup e volta do banco (prioridades › L3, decisão B). */
import { describe, expect, it } from "vitest";
import { dumpDatabase, restoreDatabase, type Query } from "../backup/backup-core.mjs";
import { createTestDb } from "./banco";

describe("backup do banco", () => {
  it("copia as tabelas do app e do login e volta a cópia num banco vazio", async () => {
    const db = await createTestDb();
    const query: Query = async (sql, params) => (await db.pg.query<Record<string, unknown>>(sql, params)).rows;
    const ana = await db.signUp("ana@univer25.test");
    await db.signUp("beto@univer25.test");
    await db.admin("select public.claim_sync_wake($1, 60)", [ana]);

    const backup = await dumpDatabase(query, { project: "teste" });
    expect(Object.keys(backup.tables)).toEqual(expect.arrayContaining(["auth.users", "public.profiles"]));
    expect(backup.tables["auth.users"]).toHaveLength(2);
    const profiles = backup.tables["public.profiles"].length;
    expect(profiles).toBe(2);

    // Outro banco, só com as migrações, e com uma conta que não estava na cópia.
    const empty = await createTestDb();
    const q2: Query = async (sql, params) => (await empty.pg.query<Record<string, unknown>>(sql, params)).rows;
    await empty.signUp("intrusa@univer25.test");
    const counts = await restoreDatabase(q2, JSON.parse(JSON.stringify(backup)));
    expect(counts["auth.users"]).toBe(2);

    const again = await dumpDatabase(q2);
    for (const [name, rows] of Object.entries(backup.tables)) expect(again.tables[name], name).toEqual(rows);
    // Os gatilhos voltam a valer depois da volta.
    await empty.signUp("nova@univer25.test");
    expect((await q2("select count(*)::int as n from public.profiles"))[0].n).toBe(profiles + 1);
  });

  it("recusa arquivo que não é backup e não muda nada", async () => {
    const db = await createTestDb();
    const query: Query = async (sql, params) => (await db.pg.query<Record<string, unknown>>(sql, params)).rows;
    await db.signUp("ana@univer25.test");
    await expect(restoreDatabase(query, { tables: {} } as never)).rejects.toThrow(/não é um backup/);
    expect((await query("select count(*)::int as n from auth.users"))[0].n).toBe(1);
  });
});
