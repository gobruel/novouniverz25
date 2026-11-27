/**
 * Monta o que o Perfil exibe: semanas da pessoa, chart pessoal da semana e
 * resumo (Top 1 de cada categoria). O cálculo fica em domain/personal-chart.
 */
import { LIMITS } from "@/domain/constants";
import { buildPersonalWeekChart } from "@/domain/personal-chart";
import type { Category, ChartEntry, MusicItem, User, Week, WeekStats } from "@/domain/types";
import type { ChartRow } from "./group-chart";
import { memberWeekPlays } from "./group-chart";
import { getItem, getUserWeeklyRanking, listClosedWeeks, listGroupsForUser, listUserRankings } from "./repository";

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
  const withData = new Set(listUserRankings(userId).filter((r) => r.entries.length > 0).map((r) => r.weekId));
  const first = all.findIndex((w) => withData.has(w.id));
  return first >= 0 ? all.slice(first) : [];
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
  const withData = new Set(listUserRankings(user.id).filter((r) => r.entries.length > 0).map((r) => r.weekId));
  let weekIndex = weeks.length - 1;
  while (weekIndex >= 0 && !withData.has(weeks[weekIndex].id)) weekIndex--;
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
