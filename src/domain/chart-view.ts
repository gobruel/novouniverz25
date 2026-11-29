/**
 * Regras de exibição do chart do grupo (regras-do-univer25.md › Busca e filtros,
 * Status e movimentos, Chart Run). Funções puras: não calculam pontos nem
 * posições (isso é do motor, Parte B); só leem o chart já pronto.
 */
import type { ChartEntry, ChartListener, GroupChartEntry, Movement } from "./types";

// ---------- Filtros ----------

/** Dados que o filtro de informações mostra ou oculta no card. */
export type StatKey = "plays" | "points" | "peak" | "weeks";

export const STAT_KEYS: StatKey[] = ["plays", "points", "peak", "weeks"];
export const MOVEMENTS: Movement[] = ["new", "up", "down", "same", "re-entry"];

export const STAT_LABEL: Record<StatKey, string> = {
  plays: "Plays",
  points: "Pontos",
  peak: "Pico",
  weeks: "Semanas",
};

/** Rótulos do filtro (filtro ranking 2.jpeg). */
export const MOVEMENT_FILTER_LABEL: Record<Movement, string> = {
  new: "Estreias",
  up: "Subiram",
  down: "Caíram",
  same: "Estáveis",
  "re-entry": "Voltaram",
};

export interface ChartFilters {
  query: string;
  /** Vazio = todos os movimentos. */
  movements: Movement[];
  /** Dados ocultos no card. */
  hiddenStats: StatKey[];
  /** "Ouvido por": membros (ids). Vazio = todos. Mostra itens no top 25 de qualquer um deles. */
  listeners: string[];
}

export const EMPTY_FILTERS: ChartFilters = { query: "", movements: [], hiddenStats: [], listeners: [] };

/**
 * Normaliza para a busca: minúsculas, sem acento das letras latinas.
 * Alfabetos não latinos ficam como estão.
 */
export function normalizeForSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * A busca procura no nome do item e no nome do artista (músicas e álbuns).
 * Movimento filtra pelo status; "Ouvido por", pelos membros que têm o item no top 25.
 */
export function filterChartEntries<T extends { entry: ChartEntry & { listeners?: ChartListener[] }; name: string; artistName?: string }>(
  rows: T[],
  filters: ChartFilters,
): T[] {
  const q = normalizeForSearch(filters.query);
  return rows.filter((row) => {
    if (q && !normalizeForSearch(row.name).includes(q) && !(row.artistName && normalizeForSearch(row.artistName).includes(q))) {
      return false;
    }
    if (filters.movements.length > 0 && !filters.movements.includes(row.entry.movement)) return false;
    if (filters.listeners.length > 0 && !(row.entry.listeners ?? []).some((l) => filters.listeners.includes(l.userId))) return false;
    return true;
  });
}

export type FilterChipKey =
  | { kind: "query" }
  | { kind: "movement"; value: Movement }
  | { kind: "stat"; value: StatKey }
  | { kind: "listener"; value: string };

export interface FilterChipView {
  id: string;
  label: string;
  key: FilterChipKey;
}

/** Etiquetas dos filtros ativos (removíveis). nameOf dá o nome do membro do "Ouvido por". */
export function activeFilterChips(filters: ChartFilters, nameOf: (userId: string) => string = (id) => id): FilterChipView[] {
  const chips: FilterChipView[] = [];
  const q = filters.query.trim();
  if (q) chips.push({ id: "query", label: `Busca: “${q}”`, key: { kind: "query" } });
  for (const m of MOVEMENTS) {
    if (filters.movements.includes(m)) chips.push({ id: `m-${m}`, label: MOVEMENT_FILTER_LABEL[m], key: { kind: "movement", value: m } });
  }
  for (const id of filters.listeners) {
    chips.push({ id: `l-${id}`, label: `Ouvido por ${nameOf(id)}`, key: { kind: "listener", value: id } });
  }
  for (const s of STAT_KEYS) {
    if (filters.hiddenStats.includes(s)) chips.push({ id: `s-${s}`, label: `Sem ${STAT_LABEL[s].toLowerCase()}`, key: { kind: "stat", value: s } });
  }
  return chips;
}

export function removeFilter(filters: ChartFilters, key: FilterChipKey): ChartFilters {
  if (key.kind === "query") return { ...filters, query: "" };
  if (key.kind === "movement") return { ...filters, movements: filters.movements.filter((m) => m !== key.value) };
  if (key.kind === "listener") return { ...filters, listeners: filters.listeners.filter((id) => id !== key.value) };
  return { ...filters, hiddenStats: filters.hiddenStats.filter((s) => s !== key.value) };
}

// ---------- Ranking exibido ----------

/** O grupo exibe 10, 15 ou 25 itens; a pontuação não muda. */
export function visibleEntries(entries: GroupChartEntry[], chartSize: number) {
  return entries.filter((e) => e.position <= chartSize);
}

// ---------- Chart Run ----------

export type ChartRunCellKind = "history" | "current" | "peak" | "peak-one" | "out";

export interface ChartRunCell {
  /** Índice da (primeira) semana no grupo (0 = primeira semana fechada). */
  weekIndex: number;
  /** Última semana da célula: difere de weekIndex só quando junta semanas fora seguidas. */
  lastWeekIndex: number;
  position: number | null;
  /** Semanas fora seguidas reunidas nesta célula (0 quando o item está no chart). */
  outWeeks: number;
  kind: ChartRunCellKind;
  /** A semana exibida também é o pico. */
  isPeak: boolean;
}

/**
 * O Chart Run da fixture começa na estreia do item e termina na semana exibida;
 * null = fora do chart. Semanas fora seguidas viram uma célula só ("2x"),
 * para o histórico não encher de "-" (regras › Chart Run).
 */
export function chartRunCells(entry: ChartEntry, currentWeekIndex: number): ChartRunCell[] {
  const run = entry.chartRun;
  const first = currentWeekIndex - run.length + 1;
  const cells: ChartRunCell[] = [];
  run.forEach((position, i) => {
    const weekIndex = first + i;
    const prev = cells[cells.length - 1];
    if (position === null) {
      if (prev?.kind === "out") {
        prev.lastWeekIndex = weekIndex;
        prev.outWeeks += 1;
      } else {
        cells.push({ weekIndex, lastWeekIndex: weekIndex, position: null, outWeeks: 1, kind: "out", isPeak: false });
      }
      return;
    }
    const isCurrent = i === run.length - 1;
    const isPeak = position === entry.peak;
    let kind: ChartRunCellKind;
    if (isCurrent) kind = "current";
    else if (position === 1) kind = "peak-one";
    else if (isPeak) kind = "peak";
    else kind = "history";
    cells.push({ weekIndex, lastWeekIndex: weekIndex, position, outWeeks: 0, kind, isPeak });
  });
  return cells;
}

/** Semana (índice no grupo) e posição da estreia. */
export function debutOf(entry: ChartEntry, currentWeekIndex: number) {
  return { weekIndex: currentWeekIndex - entry.chartRun.length + 1, position: entry.chartRun[0] ?? entry.position };
}

/** Faixas de "Semanas no chart" (Top 1, Top 5, Top 10 e o tamanho do grupo). */
export function topThresholds(chartSize: number): number[] {
  return [...new Set([1, 5, 10, chartSize])].filter((n) => n <= chartSize).sort((a, b) => a - b);
}

/** Semanas, até a exibida, em que o item esteve no Top N. */
export function weeksInTop(chartRun: (number | null)[], n: number): number {
  return chartRun.filter((p) => p !== null && p <= n).length;
}

/** Movimento de cada célula do Chart Run em relação à semana anterior (estilo das tabelas de chart). */
export type RunMove = "debut" | "up" | "down" | "same" | "re-entry" | "out";

export function chartRunMoves(cells: ChartRunCell[]): RunMove[] {
  let last: number | null = null;
  let seen = false;
  return cells.map((cell, i) => {
    if (cell.position === null) {
      last = null;
      return "out";
    }
    let move: RunMove;
    if (!seen) move = "debut";
    else if (last === null || cells[i - 1]?.position === null) move = "re-entry";
    else if (cell.position < last) move = "up";
    else if (cell.position > last) move = "down";
    else move = "same";
    seen = true;
    last = cell.position;
    return move;
  });
}
