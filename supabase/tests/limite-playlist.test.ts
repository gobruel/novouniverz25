/**
 * Limite por pessoa do /api/playlist (revisão de 10/12/2026): o banco aceita
 * um pedido por intervalo e só o servidor chama a função.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "./banco";

let db: TestDb;
let ana: { id: string };
let beto: { id: string };

const claim = async (user: string, seconds = 10) =>
  (await db.admin<{ ok: boolean }>("select public.claim_playlist_request($1, $2) as ok", [user, seconds]))[0].ok;

beforeEach(async () => {
  db = await createTestDb();
  ana = { id: await db.signUp("ana@univer25.test") };
  beto = { id: await db.signUp("beto@univer25.test") };
});

describe("limite da playlist", () => {
  it("clique duplo: aceita o primeiro e recusa o segundo", async () => {
    expect(await claim(ana.id)).toBe(true);
    expect(await claim(ana.id)).toBe(false);
  });

  it("cada pessoa tem o próprio prazo", async () => {
    expect(await claim(ana.id)).toBe(true);
    expect(await claim(beto.id)).toBe(true);
  });

  it("aceita de novo depois do prazo", async () => {
    expect(await claim(ana.id)).toBe(true);
    await db.admin("update private.playlist_requests set last_at = now() - interval '11 seconds' where user_id = $1", [ana.id]);
    expect(await claim(ana.id)).toBe(true);
  });

  it("sem login ou logado, ninguém chama a função direto", async () => {
    await expect(db.as("anon", "select public.claim_playlist_request(gen_random_uuid())")).rejects.toThrow(/permission denied/);
    await expect(db.as(ana, `select public.claim_playlist_request('${ana.id}')`)).rejects.toThrow(/permission denied/);
  });
});
