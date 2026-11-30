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

/** Uma rodada: quantos ganharam gênero e se sobrou artista para outra rodada. */
export interface GenreFill {
  found: number;
  /** O tempo acabou com artista ainda sem gênero e a rodada avançou: vale chamar outra. */
  pending: boolean;
}

/**
 * Procura o gênero em lotes de `limit` artistas, até o horário ou até acabar.
 * Um lote sem nenhum artista resolvido (só erros temporários) encerra, para não
 * repetir os mesmos artistas: a rotina do dia seguinte tenta de novo.
 */
export async function fillArtistGenres(deps: {
  client: Pick<LastfmClient, "call">;
  store: GenreStore;
  limit?: number;
  deadline?: number;
  now?: () => Date;
}): Promise<GenreFill> {
  const now = deps.now?.() ?? new Date();
  const staleBefore = new Date(now.getTime() - ARTIST_PHOTO_RENEW_DAYS * 86_400_000);
  const limit = deps.limit ?? 60;
  const late = () => deps.deadline !== undefined && Date.now() >= deps.deadline;
  let found = 0;
  let progressed = false;
  for (;;) {
    if (late()) return { found, pending: progressed };
    const batch = await deps.store.artistsWithoutGenre(limit, staleBefore);
    if (batch.length === 0) return { found, pending: false };
    let resolved = 0;
    for (const a of batch) {
      if (late()) return { found, pending: progressed || resolved > 0 };
      const tags = await artistTopTags(deps.client, a.name);
      // Erro temporário (rede, limite): tenta de novo na próxima rotina; não marca como procurado.
      if (!tags.ok) {
        if (tags.error.kind === "temporary") continue;
        await deps.store.saveGenre(a.id, null, []);
        resolved++;
        continue;
      }
      const genre = genreFromTags(tags.data, GENRES);
      // Guarda as tags (minúsculas): se a lista de gêneros mudar, dá para refazer sem a API.
      await deps.store.saveGenre(a.id, genre, tags.data.map((t) => t.trim().toLowerCase()));
      resolved++;
      if (genre) found++;
    }
    // Lote incompleto: acabou. Lote sem avanço: só erros temporários.
    if (batch.length < limit || resolved === 0) return { found, pending: false };
    progressed = true;
  }
}
