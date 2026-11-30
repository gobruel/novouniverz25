/**
 * Almanaque do grupo (regras › Personalização, perfis, exportar e Almanaque, 29/11/2026).
 * Regra pura: recebe os charts semanais fechados (só as posições visíveis), da semana
 * mais antiga para a mais recente, e devolve o ranking de cada recorde.
 */
import type { GroupChartEntry } from "./types";

export type AlmanacRecordId = "semanas-no-topo" | "reinado" | "estreias" | "all-kill" | "semanas-no-chart";

/** Um chart semanal fechado de uma categoria. */
export interface AlmanacWeek {
  weekId: string;
  entries: GroupChartEntry[];
}

export interface AlmanacRow {
  itemId: string;
  value: number;
}

/** Ordena por valor (maior primeiro) e, no empate, por quem chegou antes ao valor. */
function rank(values: Map<string, number>, firstSeen: Map<string, number>): AlmanacRow[] {
  return [...values]
    .filter(([, v]) => v > 0)
    .map(([itemId, value]) => ({ itemId, value }))
    .sort((a, b) => b.value - a.value || (firstSeen.get(a.itemId) ?? 0) - (firstSeen.get(b.itemId) ?? 0) || a.itemId.localeCompare(b.itemId));
}

const topOf = (w: AlmanacWeek) => w.entries.find((e) => e.position === 1)?.itemId;

/** Semanas no topo: total de semanas em #1. */
export function weeksAtTop(weeks: AlmanacWeek[]): AlmanacRow[] {
  const values = new Map<string, number>();
  const reached = new Map<string, number>();
  weeks.forEach((w, i) => {
    const id = topOf(w);
    if (!id) return;
    values.set(id, (values.get(id) ?? 0) + 1);
    reached.set(id, i);
  });
  return rank(values, reached);
}

/** Reinado mais longo: mais semanas seguidas em #1. */
export function longestReign(weeks: AlmanacWeek[]): AlmanacRow[] {
  const best = new Map<string, number>();
  const reached = new Map<string, number>();
  let current: string | undefined;
  let streak = 0;
  weeks.forEach((w, i) => {
    const id = topOf(w);
    streak = id && id === current ? streak + 1 : 1;
    current = id;
    if (!id) return;
    if (streak > (best.get(id) ?? 0)) {
      best.set(id, streak);
      reached.set(id, i);
    }
  });
  return rank(best, reached);
}

/** Mais semanas no chart: total de semanas no chart. */
export function weeksOnChart(weeks: AlmanacWeek[]): AlmanacRow[] {
  const values = new Map<string, number>();
  const reached = new Map<string, number>();
  weeks.forEach((w, i) =>
    w.entries.forEach((e) => {
      values.set(e.itemId, (values.get(e.itemId) ?? 0) + 1);
      reached.set(e.itemId, i);
    }),
  );
  return rank(values, reached);
}

export interface DebutRow {
  itemId: string;
  /** Posição na semana de estreia. */
  value: number;
  points: number;
}

/** Maiores estreias: melhor posição na semana de estreia; desempate pelos pontos da estreia. */
export function biggestDebuts(weeks: AlmanacWeek[]): DebutRow[] {
  const debut = new Map<string, DebutRow & { week: number }>();
  weeks.forEach((w, i) =>
    w.entries.forEach((e) => {
      if (!debut.has(e.itemId)) debut.set(e.itemId, { itemId: e.itemId, value: e.position, points: e.points, week: i });
    }),
  );
  return [...debut.values()]
    .sort((a, b) => a.value - b.value || b.points - a.points || a.week - b.week || a.itemId.localeCompare(b.itemId))
    .map(({ itemId, value, points }) => ({ itemId, value, points }));
}

/** Os três charts de uma semana, para o All Kill. */
export interface AlmanacWeekAll {
  weekId: string;
  artist: GroupChartEntry[];
  track: GroupChartEntry[];
  album: GroupChartEntry[];
}

/**
 * All Kill: semanas em que o mesmo artista é #1 em Artistas e tem a música #1 e o álbum #1.
 * `artistKeyOf` dá a chave do artista de um item (o próprio nome no artista; o artista
 * principal na música e no álbum). Devolve o ID do item de artista.
 */
export function allKills(weeks: AlmanacWeekAll[], artistKeyOf: (itemId: string) => string | undefined): AlmanacRow[] {
  const values = new Map<string, number>();
  const reached = new Map<string, number>();
  weeks.forEach((w, i) => {
    const a = w.artist.find((e) => e.position === 1)?.itemId;
    const t = w.track.find((e) => e.position === 1)?.itemId;
    const b = w.album.find((e) => e.position === 1)?.itemId;
    if (!a || !t || !b) return;
    const key = artistKeyOf(a);
    if (!key || artistKeyOf(t) !== key || artistKeyOf(b) !== key) return;
    values.set(a, (values.get(a) ?? 0) + 1);
    reached.set(a, i);
  });
  return rank(values, reached);
}
