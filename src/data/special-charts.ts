/**
 * Charts especiais do grupo a partir dos charts semanais já carregados
 * (regra pura em domain/special-charts). Aqui só se junta e se formata.
 */
import { visibleEntries } from "@/domain/chart-view";
import { aggregateSpecial, isPeriodReleased, specialPeriods, weekInPeriod, type SpecialEntry, type SpecialKind, type SpecialPeriod } from "@/domain/special-charts";
import type { Category, Group, GroupChartEntry } from "@/domain/types";
import type { ChartRow, ChartRowListener } from "./group-chart";
import { getGroupWeekChart, getItem, getUser, listWeeksForGroup } from "./repository";

const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

export const SPECIAL_KIND_LABEL: Record<SpecialKind, string> = {
  "fim-de-ano": "Fim de ano",
  "meio-do-ano": "Meio do ano",
  mensal: "Mensal",
};

/** dd/mm/aaaa */
export function brDay(day: string): string {
  const [y, m, d] = day.split("-");
  return `${d}/${m}/${y}`;
}

/** Título grande e destaque ("Novembro" "2026", "Fim de ano" "2026"). */
export function periodTitle(p: SpecialPeriod): { title: string; highlight: string } {
  return { title: p.kind === "mensal" ? MONTHS[(p.month ?? 1) - 1] : SPECIAL_KIND_LABEL[p.kind], highlight: String(p.year) };
}

const today = (now: Date) => new Date(now.getTime() - 3 * 3600_000).toISOString().slice(0, 10);

/** Edições por tipo, da mais antiga para a mais recente (as setas andam dentro do tipo). */
export function groupSpecialEditions(group: Group, now: Date): Record<SpecialKind, SpecialPeriod[]> {
  const periods = specialPeriods(listWeeksForGroup(group), group.startDate, today(now)).reverse();
  return {
    "fim-de-ano": periods.filter((p) => p.kind === "fim-de-ano"),
    "meio-do-ano": periods.filter((p) => p.kind === "meio-do-ano"),
    mensal: periods.filter((p) => p.kind === "mensal"),
  };
}

/** Linha no formato do chart semanal (mesmo ChartRow), sem movimento nem Chart Run. */
export type SpecialRow = ChartRow<GroupChartEntry>;

export type SpecialResult =
  | { status: "pending"; period: SpecialPeriod }
  | { status: "ok"; period: SpecialPeriod; rows: SpecialRow[]; weekIds: string[] };

function toEntry(e: SpecialEntry): GroupChartEntry {
  return { itemId: e.itemId, position: e.position, points: e.points, plays: e.plays, movement: "same", peak: e.peak, weeksOnChart: e.weeks, chartRun: [], listeners: e.listeners };
}

export function readSpecialChart(group: Group, period: SpecialPeriod, category: Category): SpecialResult {
  const weeks = listWeeksForGroup(group).filter((w) => weekInPeriod(w, period));
  const charts = weeks.map((w) => getGroupWeekChart(group.id, w.id, category));
  const closed = weeks.filter((_, i) => charts[i]?.status === "closed");
  if (!isPeriodReleased(period, closed)) return { status: "pending", period };
  const entries = aggregateSpecial(charts.flatMap((c) => (c?.status === "closed" ? [visibleEntries(c.entries, group.chartSize)] : [])), getItem);
  const rows: SpecialRow[] = [];
  for (const entry of entries.slice(0, group.chartSize)) {
    const item = getItem(entry.itemId);
    if (!item) continue;
    rows.push({
      entry: toEntry(entry),
      item,
      name: item.name,
      artistName: item.artistName,
      listeners: entry.listeners.map((l) => ({ user: getUser(l.userId), plays: l.plays })).filter((l): l is ChartRowListener => Boolean(l.user)),
    });
  }
  return { status: "ok", period, rows, weekIds: closed.map((w) => w.id) };
}
