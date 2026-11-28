/**
 * Scrobbles de uma semana → contagens por item, prontas para o ranking.
 * Funções puras; o formato de entrada é o do user.getRecentTracks (formato normal,
 * não o "estendido", que apaga o MBID do artista).
 *
 * - Janela: sexta 00h até a próxima sexta 00h (Brasília), sem incluir o fim.
 * - Ranking de artistas: artista principal (mainArtistName). Se o nome foi cortado,
 *   o MBID que veio é do artista combinado e não é usado.
 * - Músicas e álbuns: artista como veio (ver `[DECIDIR]` em regras › Identidade dos itens).
 * - Imagem: a estrela cinza do Last.fm conta como ausente. Artista não tem imagem pela API.
 */
import { mainArtistName, type RawItem, itemKey } from "./item-identity";
import type { Category, Week } from "./types";

/** Estrela cinza que o Last.fm devolve no lugar da imagem. */
export const LASTFM_PLACEHOLDER_IMAGE = "2a96cbd8b46e442fc41c2b86b821562f";

interface LfmImage {
  "#text"?: string;
  size?: string;
}
/** Um scrobble como vem do user.getRecentTracks. */
export interface LfmScrobble {
  name: string;
  mbid?: string;
  artist: { "#text"?: string; name?: string; mbid?: string };
  album?: { "#text"?: string; mbid?: string };
  image?: LfmImage | LfmImage[];
  date?: { uts: string };
  "@attr"?: { nowplaying?: string };
}

const asArray = <T>(x: T | T[] | undefined): T[] => (x == null ? [] : Array.isArray(x) ? x : [x]);

/**
 * Tamanho das imagens do Last.fm: a URL aceita qualquer tamanho ("/i/u/300x300/…").
 * 500×500 (~35 KB) cobre o maior uso atual (cards "Top 1") e é o mesmo da foto do Deezer.
 */
export const LASTFM_IMAGE_SIZE = "500x500";

/** Pede a imagem do Last.fm no tamanho padrão (outras URLs ficam como estão). */
export function sizedLastfmImage(url: string): string {
  return url.replace(/(lastfm[^/]*\/i\/u\/)[^/]+\//, `$1${LASTFM_IMAGE_SIZE}/`);
}

/** Imagem do Last.fm no tamanho padrão, ou null se faltar ou for a estrela cinza. */
export function bestImage(images: LfmImage | LfmImage[] | undefined): string | null {
  const url = asArray(images).map((i) => i["#text"]).filter(Boolean).at(-1);
  return url && !url.includes(LASTFM_PLACEHOLDER_IMAGE) ? sizedLastfmImage(url) : null;
}

/** Janela da semana em segundos Unix: `from` entra, `to` (a próxima sexta 00h) não. */
export function weekWindow(week: Week): { from: number; to: number } {
  const from = Math.floor(Date.parse(week.start) / 1000);
  return { from, to: from + 7 * 86400 };
}

/** Contagem de um item na semana, com o que é preciso para reconhecê-lo ou criá-lo. */
export interface WeeklyItemCount {
  raw: RawItem;
  plays: number;
  imageUrl: string | null;
}

export type WeeklyCounts = Record<Category, WeeklyItemCount[]>;

const clean = (s: string | undefined) => (s ?? "").trim();
const mbidOf = (s: string | undefined) => clean(s) || undefined;

/**
 * Soma os plays por item (pela chave de nome e MBID que vieram), separando
 * as três categorias. Ignora o que está tocando agora e o que cai fora da janela.
 */
export function countWeekScrobbles(scrobbles: LfmScrobble[], window?: { from: number; to: number }): WeeklyCounts {
  const maps: Record<Category, Map<string, WeeklyItemCount>> = { artist: new Map(), track: new Map(), album: new Map() };
  const bump = (raw: RawItem, imageUrl: string | null) => {
    const key = `${itemKey(raw.category, raw.name, raw.artistName)}|${raw.mbid ?? ""}`;
    const prev = maps[raw.category].get(key);
    if (prev) {
      prev.plays++;
      prev.imageUrl ??= imageUrl;
    } else maps[raw.category].set(key, { raw, plays: 1, imageUrl });
  };

  for (const s of scrobbles) {
    if (s["@attr"]?.nowplaying || !s.date) continue;
    const uts = Number(s.date.uts);
    if (window && (uts < window.from || uts >= window.to)) continue;
    const artist = clean(s.artist.name ?? s.artist["#text"]);
    const title = clean(s.name);
    if (!artist || !title) continue;
    const image = bestImage(s.image);

    const main = mainArtistName(artist);
    bump({ category: "artist", name: main, mbid: main === artist ? mbidOf(s.artist.mbid) : undefined }, null);
    // Sem MBID, música e álbum também usam o artista principal (decidido em 27/11/2026).
    const trackMbid = mbidOf(s.mbid);
    bump({ category: "track", name: title, artistName: trackMbid ? artist : main, mbid: trackMbid }, image);
    const album = clean(s.album?.["#text"]);
    const albumMbid = mbidOf(s.album?.mbid);
    if (album) bump({ category: "album", name: album, artistName: albumMbid ? artist : main, mbid: albumMbid }, image);
  }
  return { artist: [...maps.artist.values()], track: [...maps.track.values()], album: [...maps.album.values()] };
}
