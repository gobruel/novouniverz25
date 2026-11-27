/**
 * Chart pessoal: o ranking semanal da própria pessoa (até 25 itens),
 * com movimento, pico, semanas e Chart Run calculados a partir dos rankings
 * guardados. Não há pontos: pontuação só existe no chart do grupo
 * (prioridades.md › Decisões da Parte A › Perfil pessoal).
 *
 * Os movimentos seguem regras-do-univer25.md › Status e movimentos, aplicados
 * ao histórico da pessoa. Função pura: entra na bateria de testes da Parte B.
 */
import type { ChartEntry, Movement, UserRankingEntry, WeekStats } from "./types";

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
  const current = rankings[weekIndex] ?? [];
  const previous = weekIndex > 0 ? (rankings[weekIndex - 1] ?? []) : [];
  const positionAt = (week: number, itemId: string) => rankings[week]?.find((e) => e.itemId === itemId)?.position ?? null;

  const entries: ChartEntry[] = [...current]
    .sort((a, b) => a.position - b.position)
    .map((e) => {
      let debut = weekIndex;
      for (let w = weekIndex - 1; w >= 0; w--) if (positionAt(w, e.itemId) !== null) debut = w;
      const chartRun: (number | null)[] = [];
      for (let w = debut; w <= weekIndex; w++) chartRun.push(positionAt(w, e.itemId));
      const onChart = chartRun.filter((p): p is number => p !== null);
      const before = weekIndex > 0 ? positionAt(weekIndex - 1, e.itemId) : null;

      let movement: Movement;
      let delta: number | undefined;
      if (debut === weekIndex) movement = "new";
      else if (before === null) movement = "re-entry";
      else if (before > e.position) [movement, delta] = ["up", before - e.position];
      else if (before < e.position) [movement, delta] = ["down", e.position - before];
      else movement = "same";

      return {
        itemId: e.itemId,
        position: e.position,
        plays: e.plays,
        movement,
        delta,
        peak: Math.min(...onChart),
        weeksOnChart: onChart.length,
        chartRun,
      };
    });

  const currentIds = new Set(current.map((e) => e.itemId));
  return {
    entries,
    stats: {
      debuts: entries.filter((e) => e.movement === "new").length,
      climbers: entries.filter((e) => e.movement === "up").length,
      dropouts: previous.filter((e) => !currentIds.has(e.itemId)).length,
      totalPlays: entries.reduce((sum, e) => sum + e.plays, 0),
    },
  };
}
