/**
 * Limite por pessoa do /api/sync/acordar (prioridades › L1): o banco aceita
 * um pedido por intervalo e só o servidor chama a função.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "./banco";

let db: TestDb;
let ana: { id: string };
let beto: { id: string };

const wake = async (user: string, seconds = 60) =>
  (await db.admin<{ ok: boolean }>("select public.claim_sync_wake($1, $2) as ok", [user, seconds]))[0].ok;

beforeEach(async () => {
  db = await createTestDb();
  ana = { id: await db.signUp("ana@univer25.test") };
  beto = { id: await db.signUp("beto@univer25.test") };
});

describe("limite do acordar", () => {
  it("aceita o primeiro pedido e recusa outro dentro do prazo", async () => {
    expect(await wake(ana.id)).toBe(true);
    expect(await wake(ana.id)).toBe(false);
  });

  it("cada pessoa tem o próprio prazo", async () => {
    expect(await wake(ana.id)).toBe(true);
    expect(await wake(beto.id)).toBe(true);
  });

  it("aceita de novo depois do prazo", async () => {
    expect(await wake(ana.id)).toBe(true);
    await db.admin("update private.sync_wake_requests set last_at = now() - interval '61 seconds' where user_id = $1", [ana.id]);
    expect(await wake(ana.id)).toBe(true);
    expect(await wake(ana.id)).toBe(false);
  });

  it("sem login ou logado, ninguém chama a função direto", async () => {
    await expect(db.as("anon", "select public.claim_sync_wake(gen_random_uuid())")).rejects.toThrow(/permission denied/);
    await expect(db.as(ana, `select public.claim_sync_wake('${ana.id}')`)).rejects.toThrow(/permission denied/);
  });
});
