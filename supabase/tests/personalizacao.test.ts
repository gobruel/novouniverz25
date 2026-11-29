/**
 * Teste do redesign (29/11/2026): personalização do perfil (capa, cor de destaque
 * e música do perfil). Só o dono grava; quem vê o perfil completo lê; valores fora
 * da lista são recusados; a exportação leva a personalização.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "./banco";

let db: TestDb;
let ana: { id: string };
let beto: { id: string };

async function rpc<T = unknown>(who: { id: string } | "anon", fn: string, args: unknown[] = []): Promise<T> {
  const params = args.map((_, i) => `$${i + 1}`).join(", ");
  const rows = await db.as<{ r: T }>(who, `select public.${fn}(${params}) as r`, args);
  return rows[0].r;
}

async function look(who: { id: string }, id: string) {
  const rows = await db.as<{ cover: string | null; accent: string | null; track_name: string | null; track_artist: string | null }>(
    who,
    "select cover, accent, track_name, track_artist from public.profile_details where user_id = $1",
    [id],
  );
  return rows[0];
}

beforeEach(async () => {
  db = await createTestDb();
  ana = { id: await db.signUp("ana@univer25.test") };
  beto = { id: await db.signUp("beto@univer25.test") };
});

describe("personalização do perfil", () => {
  it("a pessoa grava capa, cor e música, e lê de volta", async () => {
    await rpc(ana, "update_profile_look", ["por-do-sol", "rosa", "Postura", "IZA", "https://img.test/postura.jpg"]);
    expect(await look(ana, ana.id)).toEqual({ cover: "por-do-sol", accent: "rosa", track_name: "Postura", track_artist: "IZA" });
  });

  it("nulo volta ao padrão; sem nome de música, artista e capa somem juntos", async () => {
    await rpc(ana, "update_profile_look", ["neon", "verde", "Postura", "IZA", null]);
    await rpc(ana, "update_profile_look", [null, null, "  ", "IZA", "https://img.test/x.jpg"]);
    expect(await look(ana, ana.id)).toEqual({ cover: null, accent: null, track_name: null, track_artist: null });
  });

  it("recusa capa, cor ou imagem fora da lista", async () => {
    await expect(rpc(ana, "update_profile_look", ["qualquer", null, null, null, null])).rejects.toThrow("invalid");
    await expect(rpc(ana, "update_profile_look", [null, "#ff0000", null, null, null])).rejects.toThrow("invalid");
    await expect(rpc(ana, "update_profile_look", [null, null, "X", "Y", "http://inseguro.test/a.jpg"])).rejects.toThrow("invalid");
  });

  it("quem não vê o perfil completo não lê a personalização; a exportação leva", async () => {
    await rpc(ana, "update_profile_look", ["oceano", "azul", null, null, null]);
    expect(await look(beto, ana.id)).toBeUndefined();
    const data = await rpc<{ profile: { look: { cover: string; accent: string } } }>(ana, "export_my_data");
    expect(data.profile.look).toMatchObject({ cover: "oceano", accent: "azul" });
  });
});
