import "server-only";
/**
 * Gênero dos artistas (Mix de gêneros, Fase 3 › lote C): a tag mais forte do
 * Last.fm (artist.getTopTags) que estiver na lista de src/data/genres.ts.
 * Roda na rotina diária, depois das fotos: artistas nunca procurados primeiro,
 * depois os procurados há mais de ARTIST_PHOTO_RENEW_DAYS (renovados junto com a foto).
 */
import { GENRES } from "@/data/genres";
import { ARTIST_PHOTO_RENEW_DAYS } from "@/domain/constants";
import { genreFromTags, type GenreId } from "@/domain/group-stats";
import type { LastfmClient, LastfmResult } from "./client";

interface TopTagsResponse {
  toptags?: { tag?: { name?: string; count?: number }[] | { name?: string; count?: number } };
}

/** Tags do artista, da mais forte para a mais fraca. */
export async function artistTopTags(client: Pick<LastfmClient, "call">, artist: string): Promise<LastfmResult<string[]>> {
  const r = await client.call<TopTagsResponse>("artist.getTopTags", { artist, autocorrect: 1 });
  if (!r.ok) return r;
  const raw = r.data.toptags?.tag;
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return { ok: true, data: list.filter((t) => typeof t.name === "string").sort((a, b) => (b.count ?? 0) - (a.count ?? 0)).map((t) => t.name as string) };
}

export interface GenreStore {
  /** Artistas sem gênero procurado, ou procurado antes de staleBefore (os nunca procurados primeiro). */
  artistsWithoutGenre(limit: number, staleBefore: Date): Promise<{ id: string; name: string }[]>;
  /** Grava o gênero (ou null) e as tags lidas, e passa o gênero para as músicas e álbuns do artista. */
  saveGenre(itemId: string, genre: GenreId | null, tags: string[]): Promise<void>;
}

/** Procura o gênero de até `limit` artistas, até o horário; devolve quantos ganharam gênero. */
export async function fillArtistGenres(deps: {
  client: Pick<LastfmClient, "call">;
  store: GenreStore;
  limit?: number;
  deadline?: number;
  now?: () => Date;
}): Promise<number> {
  const now = deps.now?.() ?? new Date();
  const staleBefore = new Date(now.getTime() - ARTIST_PHOTO_RENEW_DAYS * 86_400_000);
  let found = 0;
  for (const a of await deps.store.artistsWithoutGenre(deps.limit ?? 60, staleBefore)) {
    if (deps.deadline !== undefined && Date.now() >= deps.deadline) break;
    const tags = await artistTopTags(deps.client, a.name);
    // Erro temporário (rede, limite): tenta de novo na próxima rotina; não marca como procurado.
    if (!tags.ok) {
      if (tags.error.kind === "temporary") continue;
      await deps.store.saveGenre(a.id, null, []);
      continue;
    }
    const genre = genreFromTags(tags.data, GENRES);
    // Guarda as tags (minúsculas): se a lista de gêneros mudar, dá para refazer sem a API.
    await deps.store.saveGenre(a.id, genre, tags.data.map((t) => t.trim().toLowerCase()));
    if (genre) found++;
  }
  return found;
}
