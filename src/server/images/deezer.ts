import "server-only";
/**
 * Foto de artista pela API pública do Deezer (regras › Imagens › Foto de artista).
 * 1. Mesmo nome normalizado: aceita (entre homônimos, o de mais fãs).
 * 2. Nome diferente ("Ke$ha" × "Kesha", "宇多田ヒカル" × "Hikaru Utada",
 *    "Ajuliacosta" × "AJULLIACOSTA"): aceita um dos primeiros resultados da busca
 *    só se ele tiver pelo menos 3 músicas mais tocadas em comum com o artista no
 *    Last.fm (confirma que é o mesmo artista).
 * Guarda só o endereço (não baixa a imagem). Sem resultado: null.
 */
import { nameKey } from "@/domain/item-identity";

const API = "https://api.deezer.com";
/** O Deezer aceita 50 pedidos a cada 5 s; com folga. */
const MIN_INTERVAL_MS = 200;
/** Músicas mais tocadas em comum para aceitar um artista de nome diferente. */
export const MIN_COMMON_TOP_TRACKS = 3;
/** Quantos resultados da busca conferir quando o nome não bate. */
const CANDIDATES = 3;

interface DeezerArtist {
  id: number;
  name: string;
  nb_fan?: number;
  picture_xl?: string;
  picture_big?: string;
}

export interface DeezerOptions {
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

export type ArtistImageResult = { ok: true; url: string | null } | { ok: false };

/** Músicas mais tocadas do artista no Last.fm (para confirmar um nome diferente). */
export type TopTracksOf = (artistName: string) => Promise<string[] | null>;

/** Imagem padrão do Deezer (artista sem foto): o caminho vem vazio, ".../images/artist//...". */
const isPlaceholder = (url: string) => /\/images\/artist\/\//.test(url);

/** Título comparável: sem parênteses/colchetes ("(feat. …)", "[Live]") nem " - Remastered". */
export function trackKey(title: string): string {
  return nameKey(title.replace(/\s*[([].*?[)\]]/g, "").replace(/\s+-\s+.*$/, ""));
}

export function commonTracks(a: string[], b: string[]): number {
  const set = new Set(a.map(trackKey));
  return new Set(b.map(trackKey).filter((t) => set.has(t))).size;
}

const pictureOf = (a: DeezerArtist | undefined) => {
  // 500×500 basta para os cards e o chart (a de 1000×1000 pesa e demora).
  const url = a?.picture_big || a?.picture_xl || null;
  return url && !isPlaceholder(url) ? url : null;
};

export class DeezerArtistImages {
  private last = 0;
  private readonly fetchImpl: typeof fetch;
  private readonly sleep: (ms: number) => Promise<void>;

  constructor(opts: DeezerOptions = {}) {
    this.fetchImpl = opts.fetch ?? fetch;
    this.sleep = opts.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  }

  private async get<T>(path: string): Promise<T | null> {
    const wait = this.last + MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await this.sleep(wait);
    this.last = Date.now();
    const res = await this.fetchImpl(`${API}${path}`);
    if (!res.ok) return null;
    const body = (await res.json()) as T & { error?: unknown };
    return body.error ? null : body;
  }

  /**
   * ok: true com url null = procurou e não achou (não procurar de novo);
   * ok: false = falhou (tentar outra vez). `topTracksOf` liga a confirmação por músicas.
   */
  async find(artistName: string, topTracksOf?: TopTracksOf): Promise<ArtistImageResult> {
    try {
      const search = await this.get<{ data?: DeezerArtist[] }>(`/search/artist?limit=10&q=${encodeURIComponent(artistName)}`);
      if (!search) return { ok: false };
      const results = search.data ?? [];
      const key = nameKey(artistName);
      const same = results.filter((a) => nameKey(a.name) === key).sort((a, b) => (b.nb_fan ?? 0) - (a.nb_fan ?? 0))[0];
      if (same) return { ok: true, url: pictureOf(same) };
      if (!topTracksOf || results.length === 0) return { ok: true, url: null };

      const lastfmTracks = await topTracksOf(artistName);
      if (lastfmTracks === null) return { ok: false };
      if (lastfmTracks.length === 0) return { ok: true, url: null };
      for (const candidate of results.slice(0, CANDIDATES)) {
        const top = await this.get<{ data?: { title: string }[] }>(`/artist/${candidate.id}/top?limit=50`);
        if (!top) return { ok: false };
        if (commonTracks(lastfmTracks, (top.data ?? []).map((t) => t.title)) >= MIN_COMMON_TOP_TRACKS) {
          return { ok: true, url: pictureOf(candidate) };
        }
      }
      return { ok: true, url: null };
    } catch {
      return { ok: false };
    }
  }
}
