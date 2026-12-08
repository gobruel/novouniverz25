/**
 * Almanaque do grupo (regras › Personalização, perfis, exportar e Almanaque, 29/11/2026).
 * Regra pura: recebe os charts semanais fechados (só as posições visíveis), da semana
 * mais antiga para a mais recente, e devolve o ranking de cada recorde.
 * Empate: fica na frente quem chegou antes ao valor.
 */
import type { GroupChartEntry } from "./types";
import { ALMANAC_DEBUT_MIN_PLAYS } from "./constants";

export type AlmanacRecordId = "semanas-no-topo" | "reinado" | "estreias" | "all-kill" | "semanas-no-chart";

/** Reinado mais longo: só conta a partir de 2 semanas seguidas em #1. */
export const MIN_REIGN_WEEKS = 2;

/** Um chart semanal fechado de uma categoria. */
/** O que o Almanaque usa de cada entrada (chart do grupo ou ranking pessoal). */
export type AlmanacEntry = Pick<GroupChartEntry, "itemId" | "position" | "plays">;

export interface AlmanacWeek {
  weekId: string;
  entries: AlmanacEntry[];
}

export interface AlmanacRow {
  itemId: string;
  value: number;
  /** Semanas que fazem o recorde (para o link até a semana). */
  weekIds: string[];
}

function rank<R extends AlmanacRow>(rows: R[], reached: Map<string, number>): R[] {
  return rows
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value || (reached.get(a.itemId) ?? 0) - (reached.get(b.itemId) ?? 0) || a.itemId.localeCompare(b.itemId));
}

const topOf = (w: AlmanacWeek) => w.entries.find((e) => e.position === 1)?.itemId;

/** Semanas no topo: total de semanas em #1. */
export function weeksAtTop(weeks: AlmanacWeek[]): AlmanacRow[] {
  const rows = new Map<string, AlmanacRow>();
  const reached = new Map<string, number>();
  weeks.forEach((w, i) => {
    const id = topOf(w);
    if (!id) return;
    const row = rows.get(id) ?? { itemId: id, value: 0, weekIds: [] };
    row.value += 1;
    row.weekIds.push(w.weekId);
    rows.set(id, row);
    reached.set(id, i);
  });
  return rank([...rows.values()], reached);
}

/** Reinado mais longo: mais semanas seguidas em #1 (a partir de 2). */
export function longestReign(weeks: AlmanacWeek[]): AlmanacRow[] {
  const best = new Map<string, AlmanacRow>();
  const reached = new Map<string, number>();
  let run: string[] = [];
  let current: string | undefined;
  weeks.forEach((w, i) => {
    const id = topOf(w);
    run = id && id === current ? [...run, w.weekId] : [w.weekId];
    current = id;
    if (!id || run.length < MIN_REIGN_WEEKS) return;
    if (run.length > (best.get(id)?.value ?? 0)) {
      best.set(id, { itemId: id, value: run.length, weekIds: run });
      reached.set(id, i);
    }
  });
  return rank([...best.values()], reached);
}

export interface ChartWeeksRow extends AlmanacRow {
  peak: number;
  /** Semanas no pico. */
  weeksAtPeak: number;
  /** Está no chart da semana mais recente. */
  onChart: boolean;
}

/** Mais semanas no chart: total de semanas no chart. */
export function weeksOnChart(weeks: AlmanacWeek[]): ChartWeeksRow[] {
  const rows = new Map<string, ChartWeeksRow>();
  const reached = new Map<string, number>();
  const lastId = weeks.at(-1)?.weekId;
  weeks.forEach((w, i) =>
    w.entries.forEach((e) => {
      const row = rows.get(e.itemId) ?? { itemId: e.itemId, value: 0, weekIds: [], peak: e.position, weeksAtPeak: 0, onChart: false };
      row.value += 1;
      row.weekIds.push(w.weekId);
      if (e.position < row.peak) {
        row.peak = e.position;
        row.weeksAtPeak = 1;
      } else if (e.position === row.peak) row.weeksAtPeak += 1;
      row.onChart = w.weekId === lastId;
      rows.set(e.itemId, row);
      reached.set(e.itemId, i);
    }),
  );
  return rank([...rows.values()], reached);
}

export interface DebutRow extends AlmanacRow {
  /** Posição na semana de estreia. */
  position: number;
}

/**
 * Maiores estreias: itens que estrearam na posição escolhida (0 = todas), ordenados pelos plays
 * (só com mais de ALMANAC_DEBUT_MIN_PLAYS plays na estreia),
 * da semana de estreia (value = plays; weekIds = [semana da estreia]).
 */
export function biggestDebuts(weeks: AlmanacWeek[], position = 1): DebutRow[] {
  const seen = new Set<string>();
  const rows: (DebutRow & { week: number })[] = [];
  weeks.forEach((w, i) =>
    w.entries.forEach((e) => {
      if (seen.has(e.itemId)) return;
      seen.add(e.itemId);
      if (e.plays <= ALMANAC_DEBUT_MIN_PLAYS) return;
      if (position === 0 || e.position === position) rows.push({ itemId: e.itemId, value: e.plays, weekIds: [w.weekId], position: e.position, week: i });
    }),
  );
  return rows
    .sort((a, b) => b.value - a.value || a.week - b.week || a.itemId.localeCompare(b.itemId))
    .map(({ itemId, value, weekIds, position: p }) => ({ itemId, value, weekIds, position: p }));
}

/** Os três charts de uma semana, para o All Kill. */
export interface AlmanacWeekAll {
  weekId: string;
  artist: AlmanacEntry[];
  track: AlmanacEntry[];
  album: AlmanacEntry[];
}

/** Uma semana de All Kill: o artista, a música e o álbum que ficaram em #1. */
export interface AllKillWeek {
  weekId: string;
  artistId: string;
  trackId: string;
  albumId: string;
}

/**
 * Semanas de All Kill, da mais antiga para a mais recente: o mesmo artista é #1 em
 * Artistas e tem a música #1 e o álbum #1. `artistKeyOf` dá a chave do artista de um item
 * (o próprio nome no artista; o artista principal na música e no álbum).
 */
export function allKillWeeks(weeks: AlmanacWeekAll[], artistKeyOf: (itemId: string) => string | undefined): AllKillWeek[] {
  return weeks.flatMap((w) => {
    const artistId = w.artist.find((e) => e.position === 1)?.itemId;
    const trackId = w.track.find((e) => e.position === 1)?.itemId;
    const albumId = w.album.find((e) => e.position === 1)?.itemId;
    if (!artistId || !trackId || !albumId) return [];
    const key = artistKeyOf(artistId);
    if (!key || artistKeyOf(trackId) !== key || artistKeyOf(albumId) !== key) return [];
    return [{ weekId: w.weekId, artistId, trackId, albumId }];
  });
}

/** All Kill por artista: quantas semanas cada artista fez All Kill. Devolve o ID do item de artista. */
export function allKills(weeks: AlmanacWeekAll[], artistKeyOf: (itemId: string) => string | undefined): AlmanacRow[] {
  const rows = new Map<string, AlmanacRow>();
  const reached = new Map<string, number>();
  allKillWeeks(weeks, artistKeyOf).forEach((k, i) => {
    const row = rows.get(k.artistId) ?? { itemId: k.artistId, value: 0, weekIds: [] };
    row.value += 1;
    row.weekIds.push(k.weekId);
    rows.set(k.artistId, row);
    reached.set(k.artistId, i);
  });
  return rank([...rows.values()], reached);
}
