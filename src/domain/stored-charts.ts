/**
 * Charts guardados pelo servidor (parte 5 da etapa 2): grupo iniciado tem as
 * semanas fechadas gravadas e congeladas, e elas valem mais que o cálculo na
 * hora (que no navegador não vê, por exemplo, os rankings de quem saiu).
 * Funções puras.
 */
import { itemHistory, positionsOf, type WeekPositions } from "./chart-history";
import type { Category, GroupChartEntry, GroupWeekChart, Week, WeekStats } from "./types";

/** Chart gravado: tudo menos o Chart Run, que é montado com as semanas em volta. */
export interface StoredGroupChart {
  groupId: string;
  weekId: string;
  category: Category;
  entries: Omit<GroupChartEntry, "chartRun">[];
  stats: WeekStats;
  unavailableUserIds: string[];
}

export function storedToChart(s: StoredGroupChart, chartRunOf: (itemId: string) => (number | null)[]): GroupWeekChart {
  return {
    groupId: s.groupId,
    weekId: s.weekId,
    category: s.category,
    status: "closed",
    provisional: false,
    entries: s.entries.map((e) => ({ ...e, chartRun: chartRunOf(e.itemId) })),
    stats: s.stats,
    unavailableUserIds: s.unavailableUserIds,
  };
}

/**
 * Troca, semana a semana, o chart calculado pelo gravado (quando existe).
 * O Chart Run dos gravados sai das posições exibidas em todas as semanas até ali.
 * Movimento, pico e semanas no chart do gravado ficam como foram congelados.
 */
export function withStoredCharts(weeks: Week[], computed: GroupWeekChart[], stored: Map<string, StoredGroupChart>): GroupWeekChart[] {
  const byWeek = new Map(computed.map((c) => [c.weekId, c]));
  const history: WeekPositions[] = [];
  const out: GroupWeekChart[] = [];
  weeks.forEach((week, i) => {
    const s = stored.get(week.id);
    if (s) {
      history.push(positionsOf(s.entries));
      out.push(storedToChart(s, (itemId) => itemHistory(history, i, itemId).chartRun));
      return;
    }
    const c = byWeek.get(week.id);
    history.push(c ? positionsOf(c.entries) : null);
    if (c) out.push(c);
  });
  return out;
}

/** Semana ainda fechando: o chart aparece como "semana em fechamento", sem itens. */
export function closingChart(groupId: string, weekId: string, category: Category): GroupWeekChart {
  return {
    groupId,
    weekId,
    category,
    status: "closing",
    provisional: false,
    entries: [],
    stats: { debuts: 0, climbers: 0, dropouts: 0, totalPlays: 0 },
    unavailableUserIds: [],
  };
}
