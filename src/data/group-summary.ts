/**
 * Resumo semanal de um grupo para o Dashboard, montado a partir do chart
 * já calculado pelo motor (domain/chart-engine). Não calcula pontos nem posições.
 */
import type { Category, Group, GroupChartEntry, MusicItem, Week } from "@/domain/types";
import { getGroupWeekChart, getItem, listWeeksForGroup } from "./repository";

export const CATEGORIES: Category[] = ["artist", "track", "album"];

export interface TopItem {
  item: MusicItem;
  entry: GroupChartEntry;
}

export interface GroupWeekSummary {
  week: Week;
  /** Número da semana no grupo (1 = primeira semana fechada). */
  weekNumber: number;
  top: Record<Category, TopItem | null>;
  /** Estreias por categoria. */
  debuts: Record<Category, number>;
  /** Soma dos plays do ranking de artistas exibido (categoria padrão do chart). */
  totalPlays: number;
  provisional: boolean;
}

/** Resumo da última semana fechada do grupo (ou da semana pedida, se fechada); null se ainda não há chart. */
export function getLatestGroupSummary(group: Group, weekId?: string): GroupWeekSummary | null {
  const weeks = listWeeksForGroup(group);
  for (let i = weeks.length - 1; i >= 0; i--) {
    const week = weeks[i];
    if (weekId && week.id !== weekId) continue;
    const charts = Object.fromEntries(CATEGORIES.map((c) => [c, getGroupWeekChart(group.id, week.id, c)])) as Record<
      Category,
      ReturnType<typeof getGroupWeekChart>
    >;
    // Semana em fechamento ainda não tem resumo: o Dashboard mostra a última fechada.
    if (!CATEGORIES.some((c) => charts[c]?.status === "closed")) continue;
    // Semana fechada mas vazia (sincronização pausada): o resumo fica na última com dados (12/12/2026).
    if (!weekId && !CATEGORIES.some((c) => (charts[c]?.entries.length ?? 0) > 0)) continue;

    const top = {} as Record<Category, TopItem | null>;
    const debuts = {} as Record<Category, number>;
    for (const c of CATEGORIES) {
      const first = charts[c]?.entries[0];
      const item = first ? getItem(first.itemId) : undefined;
      top[c] = first && item ? { item, entry: first } : null;
      debuts[c] = charts[c]?.stats.debuts ?? 0;
    }
    return {
      week,
      weekNumber: i + 1,
      top,
      debuts,
      totalPlays: charts.artist?.stats.totalPlays ?? 0,
      provisional: CATEGORIES.some((c) => charts[c]?.provisional),
    };
  }
  return null;
}
