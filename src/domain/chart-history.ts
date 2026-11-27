/**
 * Histórico de um chart ao longo das semanas (regras › Status e movimentos,
 * Chart Run, Estatísticas do item). Vale para o chart do grupo e para o pessoal.
 *
 * "Estar no chart" é estar no ranking exibido daquela semana (no grupo, o Top N;
 * decidido em 27/11/2026). Funções puras.
 */
import type { Movement, WeekStats } from "./types";

/** Posição de cada item numa semana; null = semana sem chart (sem dados). */
export type WeekPositions = ReadonlyMap<string, number> | null;

export interface ItemHistory {
  movement: Movement;
  /** Diferença de posições para up/down. */
  delta?: number;
  peak: number;
  weeksOnChart: number;
  /** Da estreia até a semana exibida; null = fora do chart ("-"). */
  chartRun: (number | null)[];
}

/** Posições de uma lista já ordenada (só os itens exibidos). */
export function positionsOf(entries: { itemId: string; position: number }[]): Map<string, number> {
  return new Map(entries.map((e) => [e.itemId, e.position]));
}

/**
 * Chart Run, pico, semanas no chart e movimento do item na semana `weekIndex`.
 * - new: primeira aparição no histórico do chart;
 * - re-entry: apareceu antes, saiu e voltou;
 * - up/down/same: comparado à semana anterior.
 */
export function itemHistory(history: WeekPositions[], weekIndex: number, itemId: string): ItemHistory {
  const at = (w: number) => history[w]?.get(itemId) ?? null;
  const position = at(weekIndex);
  if (position === null) throw new Error(`O item ${itemId} não está no chart da semana ${weekIndex}.`);

  let debut = weekIndex;
  for (let w = weekIndex - 1; w >= 0; w--) if (at(w) !== null) debut = w;
  const chartRun: (number | null)[] = [];
  for (let w = debut; w <= weekIndex; w++) chartRun.push(at(w));
  const onChart = chartRun.filter((p): p is number => p !== null);
  const before = weekIndex > 0 ? at(weekIndex - 1) : null;

  const base = { peak: Math.min(...onChart), weeksOnChart: onChart.length, chartRun };
  if (debut === weekIndex) return { ...base, movement: "new" };
  if (before === null) return { ...base, movement: "re-entry" };
  if (before > position) return { ...base, movement: "up", delta: before - position };
  if (before < position) return { ...base, movement: "down", delta: position - before };
  return { ...base, movement: "same" };
}

/**
 * Estatísticas da semana: estreias, subidas, saídas (estavam no chart da
 * semana anterior e não estão nesta) e a soma dos plays do ranking exibido.
 */
export function weekStats(
  current: { itemId: string; plays: number; movement: Movement }[],
  previous: WeekPositions,
): WeekStats {
  const ids = new Set(current.map((e) => e.itemId));
  return {
    debuts: current.filter((e) => e.movement === "new").length,
    climbers: current.filter((e) => e.movement === "up").length,
    dropouts: previous ? [...previous.keys()].filter((id) => !ids.has(id)).length : 0,
    totalPlays: current.reduce((sum, e) => sum + e.plays, 0),
  };
}
