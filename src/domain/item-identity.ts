/**
 * Identidade dos itens (regras-do-univer25.md › Identidade dos itens).
 * Funções puras: reconhecem a qual item interno um nome vindo da fonte pertence.
 *
 * - Cada item guarda todos os identificadores já vistos: os MBIDs e as grafias
 *   (chaves de nome). Qualquer um deles reconhece o item, para o histórico
 *   não se dividir quando o Last.fm muda a escrita ou passa a mandar o MBID.
 * - Ordem: MBID já conhecido; senão, a chave de nome (do item ou de um alias).
 *   Um MBID novo com uma grafia conhecida é ligado ao item dessa grafia.
 * - Chave de nome: músicas e álbuns usam artista + título normalizados; artistas, só o nome.
 * - Normalizar: minúsculas, sem acento das letras latinas, sem pontuação.
 *   Alfabetos não latinos ficam como estão. Nome vazio depois de normalizar
 *   (como "!!!") usa o nome original como chave.
 * - Só igualdade exata da chave une itens. Nomes apenas parecidos não são unidos.
 */
import { ARTIST_BRACKET_MARKERS, ARTIST_FEATURE_MARKERS } from "./constants";
import type { Category, ItemAlias, ItemMbidLink, MusicItem } from "./types";

// ---------- Artista principal (artistas combinados) ----------

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Marcador como palavra inteira: "feat" não casa com "Feather"; "feat." exige o ponto.
const markerRe = (m: string) => escapeRe(m) + (m.endsWith(".") ? "" : "(?![\\p{L}\\p{N}])");
const FEATURE_RE = new RegExp(`\\s+(?:${ARTIST_FEATURE_MARKERS.map(markerRe).join("|")})(?:\\s|$)`, "iu");
const BRACKET_RE = new RegExp(
  `\\s*[(\\[][^)\\]]*(?<![\\p{L}\\p{N}])(?:${ARTIST_BRACKET_MARKERS.map(markerRe).join("|")})[^)\\]]*[)\\]]`,
  "giu",
);

/**
 * Nome do artista principal para o ranking de artistas: corta no primeiro
 * marcador de participação ("Nubiyan Twist featuring Eniola" → "Nubiyan Twist")
 * e tira trechos entre parênteses/colchetes com participação ou remix.
 * "&", "X", "and", "vs." e vírgula não separam. Se sobrar nada, o nome original.
 */
export function mainArtistName(artist: string): string {
  const original = artist.trim();
  let name = original.replace(BRACKET_RE, "");
  const cut = name.match(FEATURE_RE);
  if (cut?.index !== undefined) name = name.slice(0, cut.index);
  name = name.replace(/[\s,;:\-–—/]+$/u, "").trim();
  return name || original;
}

/** Minúsculas, sem acento das letras latinas, sem pontuação, espaços simples. */
export function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/\p{P}/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Nome normalizado; se ficar vazio, o nome original. */
export function nameKey(name: string): string {
  return normalizeName(name) || name;
}

const SEP = "␟";

/** Chave de reconhecimento pelo nome. Músicas e álbuns: artista + título. */
export function itemKey(category: Category, name: string, artistName?: string): string {
  if (category === "artist") return nameKey(name);
  return `${nameKey(artistName ?? "")}${SEP}${nameKey(name)}`;
}

/** Chave de um alias (o alias guarda os nomes já normalizados). */
export function aliasKey(alias: ItemAlias): string {
  return alias.category === "artist" ? alias.normalizedName : `${alias.normalizedArtist ?? ""}${SEP}${alias.normalizedName}`;
}

// ---------- Desempate alfabético ----------

/** Nome e artista usados no desempate alfabético. */
export type ItemNames = (itemId: string) => Pick<MusicItem, "name" | "artistName"> | undefined;

function compareText(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Nome normalizado, depois artista normalizado, depois ID interno. */
export function compareItemsByName(names: ItemNames) {
  const keys = new Map<string, { name: string; artist: string }>();
  const keyOf = (id: string) => {
    let k = keys.get(id);
    if (!k) {
      const item = names(id);
      keys.set(id, (k = { name: nameKey(item?.name ?? id), artist: nameKey(item?.artistName ?? "") }));
    }
    return k;
  };
  return (a: string, b: string) => {
    const ka = keyOf(a);
    const kb = keyOf(b);
    return compareText(ka.name, kb.name) || compareText(ka.artist, kb.artist) || compareText(a, b);
  };
}

// ---------- Reconhecer o item ----------

/** Como o item chega da fonte (Last.fm ou fictícia). */
export interface RawItem {
  category: Category;
  name: string;
  artistName?: string;
  mbid?: string;
}

export interface ItemIndex {
  byMbid: Map<string, string>;
  byKey: Map<string, string>;
}

const scoped = (category: Category, key: string) => `${category}:${key}`;

/** Entradas do índice que um item que chega da fonte ocupa (grafia e, se vier, MBID). */
export function indexKeysOf(raw: RawItem): { key: string; mbid?: string } {
  return { key: scoped(raw.category, itemKey(raw.category, raw.name, raw.artistName)), ...(raw.mbid ? { mbid: scoped(raw.category, raw.mbid) } : {}) };
}

/** Índice de todos os identificadores conhecidos: MBIDs, grafias dos itens e aliases. */
export function buildItemIndex(items: MusicItem[], aliases: ItemAlias[] = [], mbidLinks: ItemMbidLink[] = []): ItemIndex {
  const index: ItemIndex = { byMbid: new Map(), byKey: new Map() };
  for (const item of items) {
    index.byKey.set(scoped(item.category, itemKey(item.category, item.name, item.artistName)), item.id);
    if (item.mbid) index.byMbid.set(scoped(item.category, item.mbid), item.id);
  }
  for (const alias of aliases) index.byKey.set(scoped(alias.category, aliasKey(alias)), alias.itemId);
  for (const link of mbidLinks) index.byMbid.set(scoped(link.category, link.mbid), link.itemId);
  return index;
}

/**
 * ID interno do item, ou null quando é um item novo (quem chama cria o item
 * com o nome desta primeira aparição e chama `learnIdentifiers`).
 */
export function resolveItemId(raw: RawItem, index: ItemIndex): string | null {
  if (raw.mbid) {
    const byMbid = index.byMbid.get(scoped(raw.category, raw.mbid));
    if (byMbid) return byMbid;
  }
  return index.byKey.get(scoped(raw.category, itemKey(raw.category, raw.name, raw.artistName))) ?? null;
}

/** Identificadores novos a guardar depois de reconhecer (ou criar) um item. */
export interface LearnedIdentifiers {
  alias?: ItemAlias;
  mbidLink?: ItemMbidLink;
}

/**
 * Guarda no índice a grafia e o MBID desta aparição, se ainda não eram
 * conhecidos, e devolve o que precisa ser gravado (alias e ligação de MBID).
 * Assim a próxima aparição com qualquer um deles cai no mesmo item.
 */
export function learnIdentifiers(index: ItemIndex, raw: RawItem, itemId: string): LearnedIdentifiers {
  const learned: LearnedIdentifiers = {};
  const key = scoped(raw.category, itemKey(raw.category, raw.name, raw.artistName));
  if (!index.byKey.has(key)) {
    index.byKey.set(key, itemId);
    learned.alias = {
      category: raw.category,
      normalizedName: nameKey(raw.name),
      ...(raw.category === "artist" ? {} : { normalizedArtist: nameKey(raw.artistName ?? "") }),
      itemId,
    };
  }
  if (raw.mbid && !index.byMbid.has(scoped(raw.category, raw.mbid))) {
    index.byMbid.set(scoped(raw.category, raw.mbid), itemId);
    learned.mbidLink = { category: raw.category, mbid: raw.mbid, itemId };
  }
  return learned;
}
