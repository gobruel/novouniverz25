/**
 * Monta o que o Perfil exibe: semanas da pessoa, chart pessoal da semana e
 * resumo (Top 1 de cada categoria). O cálculo fica em domain/personal-chart.
 */
import { LIMITS } from "@/domain/constants";
import { buildPersonalWeekChart } from "@/domain/personal-chart";
import { aggregatePersonalSpecial, isPeriodReleased, specialPeriods, weekInPeriod, type SpecialKind, type SpecialPeriod } from "@/domain/special-charts";
import type { Category, ChartEntry, MusicItem, User, Week, WeekStats } from "@/domain/types";
import type { ChartRow } from "./group-chart";
import { memberWeekPlays } from "./group-chart";
import { getItem, getUserWeeklyRanking, listClosedWeeks, listGroupsForUser, userWeeksWithData } from "./repository";

/** O chart pessoal é o ranking guardado: até 25 itens. */
export const PERSONAL_CHART_SIZE = LIMITS.individualRankingSize;

export interface PersonalWeekView {
  week: Week;
  weekIndex: number;
  stats: WeekStats;
  rows: ChartRow<ChartEntry>[];
}

/**
 * - "ok": há ranking na semana e na categoria;
 * - "no-history": a pessoa ainda não tem nenhuma semana com dados;
 * - "empty-week": a semana fechou sem dados da pessoa (não ouviu nada ou a sincronização falhou).
 */
export type PersonalWeekResult =
  | { status: "ok"; view: PersonalWeekView }
  | { status: "no-history" }
  | { status: "empty-week"; week: Week; weekIndex: number };

/** Semanas fechadas desde a primeira semana com dados da pessoa. */
export function personalWeeks(userId: string): Week[] {
  const all = listClosedWeeks();
  const withData = userWeeksWithData(userId);
  const first = all.findIndex((w) => withData.has(w.id));
  return first >= 0 ? all.slice(first) : [];
}

/** Última semana com dados da pessoa (as telas abrem nela; decidido em 12/12/2026). -1 se nenhuma. */
export function latestPersonalWeekWithData(userId: string, weeks: Week[] = personalWeeks(userId)): number {
  const withData = userWeeksWithData(userId);
  let i = weeks.length - 1;
  while (i >= 0 && !withData.has(weeks[i].id)) i--;
  return i;
}

export function readPersonalWeek(userId: string, weekId: string | null, category: Category): PersonalWeekResult {
  const weeks = personalWeeks(userId);
  if (weeks.length === 0) return { status: "no-history" };
  const found = weekId ? weeks.findIndex((w) => w.id === weekId) : -1;
  const weekIndex = found >= 0 ? found : weeks.length - 1;
  const week = weeks[weekIndex];
  const hasData = (["artist", "track", "album"] as Category[]).some((c) => (getUserWeeklyRanking(userId, week.id, c)?.entries.length ?? 0) > 0);
  if (!hasData) return { status: "empty-week", week, weekIndex };

  const rankings = weeks.map((w) => {
    const entries = getUserWeeklyRanking(userId, w.id, category)?.entries;
    return entries && entries.length > 0 ? entries : null;
  });
  const chart = buildPersonalWeekChart(rankings, weekIndex);
  const rows: ChartRow<ChartEntry>[] = [];
  for (const entry of chart.entries) {
    const item = getItem(entry.itemId);
    if (!item) continue;
    rows.push({ entry, item, name: item.name, artistName: item.artistName, listeners: [] });
  }
  return { status: "ok", view: { week, weekIndex, stats: chart.stats, rows } };
}

export interface ProfileSummary {
  /** Última semana fechada em que a pessoa tem dados. */
  week: Week | null;
  weekIndex: number;
  top: Record<Category, MusicItem | null>;
  /** Plays da última semana fechada (ranking de artistas, como na aba Membros). */
  weekPlays: number | null;
  groupCount: number;
}

/** Cabeçalho e resumo semanal do perfil. */
export function profileSummary(user: User): ProfileSummary {
  const weeks = personalWeeks(user.id);
  const weekIndex = latestPersonalWeekWithData(user.id, weeks);
  const week = weeks[weekIndex] ?? null;
  const topOf = (category: Category) => {
    const first = week ? getUserWeeklyRanking(user.id, week.id, category)?.entries.find((e) => e.position === 1) : undefined;
    return (first && getItem(first.itemId)) ?? null;
  };
  return {
    week,
    weekIndex,
    top: { artist: topOf("artist"), track: topOf("track"), album: topOf("album") },
    weekPlays: week ? memberWeekPlays(user.id, week.id) : null,
    groupCount: listGroupsForUser(user.id).length,
  };
}

const todayBr = (now: Date) => new Date(now.getTime() - 3 * 3600_000).toISOString().slice(0, 10);

/** Edições do especial do perfil por tipo, da mais antiga para a mais recente. */
export function personalSpecialEditions(userId: string, now: Date): Record<SpecialKind, SpecialPeriod[]> {
  const weeks = personalWeeks(userId);
  const periods = weeks.length > 0 ? specialPeriods(weeks, weeks[0].start.slice(0, 10), todayBr(now)).reverse() : [];
  return {
    "fim-de-ano": periods.filter((p) => p.kind === "fim-de-ano"),
    "meio-do-ano": periods.filter((p) => p.kind === "meio-do-ano"),
    mensal: periods.filter((p) => p.kind === "mensal"),
  };
}

export type PersonalSpecialResult =
  | { status: "pending"; period: SpecialPeriod }
  | { status: "ok"; period: SpecialPeriod; rows: ChartRow<ChartEntry>[] };

/** Especial do perfil: soma os plays do top 25 de cada semana do período (domain/special-charts). */
export function readPersonalSpecial(userId: string, period: SpecialPeriod, category: Category): PersonalSpecialResult {
  const weeks = personalWeeks(userId).filter((w) => weekInPeriod(w, period));
  if (!isPeriodReleased(period, weeks)) return { status: "pending", period };
  const entries = aggregatePersonalSpecial(weeks.map((w) => getUserWeeklyRanking(userId, w.id, category)?.entries ?? []), getItem);
  const rows: ChartRow<ChartEntry>[] = [];
  for (const e of entries.slice(0, PERSONAL_CHART_SIZE)) {
    const item = getItem(e.itemId);
    if (!item) continue;
    const entry: ChartEntry = { itemId: e.itemId, position: e.position, plays: e.plays, movement: "same", peak: e.peak, weeksOnChart: e.weeks, chartRun: [] };
    rows.push({ entry, item, name: item.name, artistName: item.artistName, listeners: [] });
  }
  return { status: "ok", period, rows };
}
