/**
 * Fase 3, lote C, fatia 10 (regras › Social da Fase 3 › Mix de gêneros):
 * gênero do artista gravado só pelo servidor, com as tags lidas; música e álbum herdam.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { GENRES } from "@/data/genres";
import { createTestDb, type TestDb } from "./banco";

let db: TestDb;
let ana: { id: string };

const insertItem = async (category: string, name: string, normalized: string, artist = "") =>
  (
    await db.admin<{ id: string }>(
      "insert into public.items (category, name, normalized_name, normalized_artist, artist_name) values ($1, $2, $3, $4, nullif($4, '')) returning id",
      [category, name, normalized, artist],
    )
  )[0].id;
const setGenre = (id: string, genre: string | null, tags: string[] = []) => db.admin("select public.set_artist_genre($1, $2, $3)", [id, genre, tags]);
const row = async (id: string) =>
  (await db.admin<{ genre: string | null; checked: string | null; tags: string[] | null }>(
    "select genre, genre_checked_at as checked, lastfm_tags as tags from public.items where id = $1",
    [id],
  ))[0];

beforeEach(async () => {
  db = await createTestDb();
  ana = { id: await db.signUp("ana@univer25.test") };
});

describe("gênero dos itens", () => {
  it("o servidor grava o gênero e as tags do artista; o gênero passa para as músicas e álbuns", async () => {
    const iza = await insertItem("artist", "IZA", "iza");
    const musica = await insertItem("track", "Pesadão", "pesadao", "iza");
    const outro = await insertItem("track", "Outra", "outra", "luisa");
    await setGenre(iza, "mpb", ["seen live", "mpb", "pop"]);
    expect(await row(iza)).toMatchObject({ genre: "mpb", tags: ["seen live", "mpb", "pop"] });
    expect((await row(iza)).checked).not.toBeNull();
    expect((await row(musica)).genre).toBe("mpb");
    expect((await row(outro)).genre).toBeNull();
  });

  it("guarda só as 10 tags mais fortes", async () => {
    const iza = await insertItem("artist", "IZA", "iza");
    await setGenre(iza, "pop", Array.from({ length: 15 }, (_, i) => `t${i}`));
    expect((await row(iza)).tags).toHaveLength(10);
  });

  it("música e álbum novos herdam o gênero que o artista já tem", async () => {
    const iza = await insertItem("artist", "IZA", "iza");
    await setGenre(iza, "pop");
    const album = await insertItem("album", "Afrodhit", "afrodhit", "iza");
    expect((await row(album)).genre).toBe("pop");
  });

  it("sem tag da lista fica sem gênero, mas marcado como procurado", async () => {
    const x = await insertItem("artist", "X", "x");
    await setGenre(x, null, ["female vocalists"]);
    const r = await row(x);
    expect(r.genre).toBeNull();
    expect(r.checked).not.toBeNull();
  });

  it("só o servidor grava; o navegador lê o gênero; só os gêneros da lista (os mesmos do app)", async () => {
    const iza = await insertItem("artist", "IZA", "iza");
    await expect(db.as(ana, "select public.set_artist_genre($1, 'pop', '{}')", [iza])).rejects.toThrow(/permission denied/);
    expect(await db.as(ana, "select genre from public.items where id = $1", [iza])).toEqual([{ genre: null }]);
    await expect(setGenre(iza, "brasileira")).rejects.toThrow(/check/);
    for (const g of GENRES) await setGenre(iza, g.id);
    expect(GENRES).toHaveLength(16);
  });
});
