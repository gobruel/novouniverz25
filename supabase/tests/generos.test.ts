/**
 * Fase 3, lote C, fatia 10 (regras › Social da Fase 3 › Mix de gêneros):
 * gênero do artista gravado só pelo servidor; música e álbum herdam.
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
const genreOf = async (id: string) => (await db.admin<{ genre: string | null }>("select genre from public.items where id = $1", [id]))[0].genre;

beforeEach(async () => {
  db = await createTestDb();
  ana = { id: await db.signUp("ana@univer25.test") };
});

describe("gênero dos itens", () => {
  it("o servidor grava o gênero do artista e ele passa para as músicas e álbuns", async () => {
    const iza = await insertItem("artist", "IZA", "iza");
    const musica = await insertItem("track", "Pesadão", "pesadao", "iza");
    const outro = await insertItem("track", "Outra", "outra", "luisa");
    await db.admin("select public.set_artist_genre($1, 'brasileira')", [iza]);
    expect(await genreOf(iza)).toBe("brasileira");
    expect(await genreOf(musica)).toBe("brasileira");
    expect(await genreOf(outro)).toBeNull();
    const [{ checked }] = await db.admin<{ checked: string | null }>("select genre_checked_at as checked from public.items where id = $1", [iza]);
    expect(checked).not.toBeNull();
  });

  it("música e álbum novos herdam o gênero que o artista já tem", async () => {
    const iza = await insertItem("artist", "IZA", "iza");
    await db.admin("select public.set_artist_genre($1, 'pop')", [iza]);
    const album = await insertItem("album", "Afrodhit", "afrodhit", "iza");
    expect(await genreOf(album)).toBe("pop");
  });

  it("sem tag da lista fica sem gênero, mas marcado como procurado", async () => {
    const x = await insertItem("artist", "X", "x");
    await db.admin("select public.set_artist_genre($1, null)", [x]);
    const [row] = await db.admin<{ genre: string | null; checked: string | null }>("select genre, genre_checked_at as checked from public.items where id = $1", [x]);
    expect(row.genre).toBeNull();
    expect(row.checked).not.toBeNull();
  });

  it("só o servidor grava; o navegador lê o gênero; só os 5 da lista (os mesmos do app)", async () => {
    const iza = await insertItem("artist", "IZA", "iza");
    await expect(db.as(ana, "select public.set_artist_genre($1, 'pop')", [iza])).rejects.toThrow(/permission denied/);
    expect(await db.as(ana, "select genre from public.items where id = $1", [iza])).toEqual([{ genre: null }]);
    await expect(db.admin("select public.set_artist_genre($1, 'forro')", [iza])).rejects.toThrow(/check/);
    for (const g of GENRES) await db.admin("select public.set_artist_genre($1, $2)", [iza, g.id]);
  });
});
