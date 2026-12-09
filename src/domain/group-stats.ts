/**
 * Estatísticas do grupo (regras › Social da Fase 3 › Estatísticas do grupo e
 * Match): Maiores ouvintes, Ouvinte do momento, Match do grupo e Mix de gêneros.
 * Funções puras; só contam o que foi coletado no top 25 de cada pessoa.
 */
import { compareItemsByName, type ItemNames } from "./item-identity";
import { friendMatch } from "./social-rules";
import type { Category, UserRankingEntry } from "./types";

const CATEGORIES: Category[] = ["artist", "track", "album"];

// ---------- Maiores ouvintes e Ouvinte do momento ----------

export interface ListenerTotal {
  userId: string;
  name: string;
  /** Soma do top 25 de artistas na semana (null: sem dados). */
  plays: number | null;
}

/** Top 3 pela soma do top 25 de artistas; empate pelo nome, em ordem alfabética; sem dados não entra. */
export function topListeners(list: ListenerTotal[], n = 3): (ListenerTotal & { plays: number })[] {
  return list
    .filter((l): l is ListenerTotal & { plays: number } => l.plays !== null && l.plays > 0)
    .sort((a, b) => b.plays - a.plays || a.name.localeCompare(b.name, "pt-BR"))
    .slice(0, n);
}

export interface MomentArtist {
  itemId: string;
  /** Plays do artista na semana. */
  plays: number;
  /** Quanto o artista pesou na semana da pessoa (0–100): plays dele ÷ soma do top 25 de artistas. */
  share: number;
}

/**
 * Ouvinte do momento (decidido em 28/11/2026): o artista mais ouvido pela pessoa,
 * os plays dele e quanto ele pesou na semana dela (no lugar das "horas ouvidas",
 * que o Last.fm não dá).
 */
export function momentArtist(artists: UserRankingEntry[]): MomentArtist | null {
  if (artists.length === 0) return null;
  const total = artists.reduce((s, e) => s + e.plays, 0);
  const top = [...artists].sort((a, b) => a.position - b.position || b.plays - a.plays)[0];
  return { itemId: top.itemId, plays: top.plays, share: total > 0 ? Math.round((top.plays / total) * 100) : 0 };
}

// ---------- Match do grupo ----------

export type MemberRanking = { userId: string; ranking: Record<Category, UserRankingEntry[]> };

export interface GroupMatch {
  /** Média do Match de todos os pares (0–100). */
  percent: number;
  /** Membros que entraram na conta (com dados na semana). */
  members: string[];
  pairs: { a: string; b: string; percent: number }[];
  /** Itens no top 25 de todos esses membros, por categoria (mais plays somados primeiro). */
  common: Record<Category, string[]>;
}

const hasData = (r: Record<Category, UserRankingEntry[]>) => CATEGORIES.some((c) => r[c].length > 0);

/**
 * Match do grupo (decidido em 28/11/2026): média do Match entre amigos de todos
 * os pares de membros com dados na semana. Precisa de pelo menos 2 pessoas.
 */
export function groupMatch(all: MemberRanking[], size = 25): GroupMatch | null {
  const members = all.filter((m) => hasData(m.ranking));
  if (members.length < 2) return null;
  const pairs: GroupMatch["pairs"] = [];
  for (let i = 0; i < members.length; i++) {
    for (let j = i + 1; j < members.length; j++) {
      pairs.push({ a: members[i].userId, b: members[j].userId, percent: friendMatch(members[i].ranking, members[j].ranking, size) });
    }
  }
  const percent = Math.round(pairs.reduce((s, p) => s + p.percent, 0) / pairs.length);
  const common = {} as Record<Category, string[]>;
  for (const c of CATEGORIES) {
    const plays = new Map<string, number>();
    const count = new Map<string, number>();
    for (const m of members) {
      for (const e of m.ranking[c]) {
        if (e.position > size) continue;
        count.set(e.itemId, (count.get(e.itemId) ?? 0) + 1);
        plays.set(e.itemId, (plays.get(e.itemId) ?? 0) + e.plays);
      }
    }
    common[c] = [...count].filter(([, n]) => n === members.length).map(([id]) => id).sort((a, b) => (plays.get(b) ?? 0) - (plays.get(a) ?? 0));
  }
  return { percent, members: members.map((m) => m.userId), pairs: pairs.sort((x, y) => y.percent - x.percent), common };
}

// ---------- Mix de gêneros ----------

export type GenreId =
  | "pop"
  | "rock"
  | "indie"
  | "metal"
  | "hip-hop"
  | "rnb"
  | "eletronica"
  | "k-pop"
  | "latina"
  | "funk"
  | "mpb"
  | "sertanejo"
  | "samba-pagode"
  | "gospel"
  | "jazz"
  | "country";

/** A primeira tag (a mais forte) que está na lista define o gênero; nenhuma: null. */
export function genreFromTags(tags: string[], genres: { id: GenreId; tags: string[] }[]): GenreId | null {
  for (const raw of tags) {
    const tag = raw.trim().toLowerCase();
    const found = genres.find((g) => g.tags.includes(tag));
    if (found) return found.id;
  }
  return null;
}

export interface GenreCount {
  genre: GenreId;
  count: number;
}

/** Itens do chart por gênero, do maior para o menor (empate pela ordem da lista); itens sem gênero não contam. */
export function genreMix(genres: (GenreId | null | undefined)[], order: GenreId[]): GenreCount[] {
  const counts = new Map<GenreId, number>();
  for (const g of genres) if (g) counts.set(g, (counts.get(g) ?? 0) + 1);
  return [...counts]
    .map(([genre, count]) => ({ genre, count }))
    .sort((a, b) => b.count - a.count || order.indexOf(a.genre) - order.indexOf(b.genre));
}

/**
 * Frase do Dashboard (decidido em 28/11/2026): o gênero #1 da semana e quanto a
 * fatia dele mudou desde a semana anterior, em pontos percentuais. delta null:
 * sem semana anterior com gênero.
 */
export function genreShift(current: GenreCount[], previous: GenreCount[] | null): { genre: GenreId; delta: number | null } | null {
  const top = current[0];
  if (!top) return null;
  const share = (list: GenreCount[], g: GenreId) => {
    const total = list.reduce((s, x) => s + x.count, 0);
    return total ? ((list.find((x) => x.genre === g)?.count ?? 0) / total) * 100 : null;
  };
  const now = share(current, top.genre)!;
  const before = previous && previous.length ? share(previous, top.genre) : null;
  return { genre: top.genre, delta: before === null ? null : Math.round(now - before) };
}

/**
 * Junta os rankings semanais de um membro num ranking do período (charts especiais):
 * plays somados por item, ordem por plays (empate pelo id), top `size`.
 */
export function mergeRankings(weeks: UserRankingEntry[][], size = 25, names: ItemNames = () => undefined): UserRankingEntry[] {
  if (weeks.length === 1) return weeks[0];
  // Desempate único sem pontos (09/12/2026): plays, pico e semanas no período, nome.
  const acc = new Map<string, { plays: number; peak: number; weeks: number }>();
  for (const w of weeks) {
    for (const e of w) {
      const a = acc.get(e.itemId);
      if (a) {
        a.plays += e.plays;
        a.weeks += 1;
        a.peak = Math.min(a.peak, e.position);
      } else acc.set(e.itemId, { plays: e.plays, peak: e.position, weeks: 1 });
    }
  }
  const byName = compareItemsByName(names);
  return [...acc]
    .sort(([ia, a], [ib, b]) => b.plays - a.plays || a.peak - b.peak || b.weeks - a.weeks || byName(ia, ib))
    .slice(0, size)
    .map(([itemId, a], i) => ({ itemId, plays: a.plays, position: i + 1 }));
}
