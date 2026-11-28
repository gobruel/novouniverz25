/**
 * Cadastro interrompido (regras › Amizade e perfil): a conta nasce sem
 * "perfil confirmado"; salvar nome e @ marca. Só a própria pessoa consulta.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "./banco";

let db: TestDb;
let ana: { id: string };

beforeEach(async () => {
  db = await createTestDb();
  ana = { id: await db.signUp("ana@univer25.test") };
});

describe("perfil confirmado", () => {
  it("conta nova ainda não confirmou; salvar nome e @ confirma", async () => {
    expect(await db.as(ana, "select public.profile_confirmed() as ok")).toEqual([{ ok: false }]);
    await db.as(ana, "select public.update_profile('Ana', 'ana.ouve')");
    expect(await db.as(ana, "select public.profile_confirmed() as ok")).toEqual([{ ok: true }]);
  });

  it("visitante não consulta", async () => {
    await expect(db.as("anon", "select public.profile_confirmed()")).rejects.toThrow(/permission denied/);
  });
});
