/**
 * Chart pessoal: o ranking semanal da própria pessoa (até 25 itens),
 * com movimento, pico, semanas e Chart Run calculados a partir dos rankings
 * guardados. Não há pontos: pontuação só existe no chart do grupo
 * (prioridades.md › Decisões da Parte A › Perfil pessoal).
 *
 * Usa o mesmo histórico do chart do grupo (chart-history.ts). Função pura.
 */
import { itemHistory, positionsOf, weekStats, type WeekPositions } from "./chart-history";
import type { ChartEntry, UserRankingEntry, WeekStats } from "./types";

export interface PersonalWeekChart {
  entries: ChartEntry[];
  stats: WeekStats;
}

/**
 * @param rankings ranking da categoria em cada semana, da mais antiga para a mais
 *   recente; null = a pessoa não tem dados naquela semana (semana vazia).
 * @param weekIndex semana exibida.
 */
export function buildPersonalWeekChart(rankings: (UserRankingEntry[] | null)[], weekIndex: number): PersonalWeekChart {
  const history: WeekPositions[] = rankings.map((r) => (r ? positionsOf(r) : null));
  const current = [...(rankings[weekIndex] ?? [])].sort((a, b) => a.position - b.position);
  const entries: ChartEntry[] = current.map((e) => ({
    itemId: e.itemId,
    position: e.position,
    plays: e.plays,
    ...itemHistory(history, weekIndex, e.itemId),
  }));
  return { entries, stats: weekStats(entries, weekIndex > 0 ? history[weekIndex - 1] : null) };
}
