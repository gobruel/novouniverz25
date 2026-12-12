/**
 * Monta o que a tela de Grupo exibe a partir do chart já calculado
 * pelo motor (domain/chart-engine). Não calcula pontos nem posições.
 */
import { visibleEntries } from "@/domain/chart-view";
import type { Category, ChartEntry, Group, GroupChartEntry, GroupWeekChart, MusicItem, User, Week } from "@/domain/types";
import { getGroupWeekChart, getItem, getUser, getUserWeeklyRanking, listWeeksForGroup } from "./repository";

export interface ChartRowListener {
  user: User;
  plays: number;
}

/** Um item na lista do chart. O do grupo traz pontos; o pessoal, não. */
export interface ChartRow<E extends ChartEntry = GroupChartEntry | ChartEntry> {
  entry: E;
  item: MusicItem;
  /** Nome usado na busca e na tela. */
  name: string;
  /** Artista de músicas e álbuns (a busca também procura aqui). */
  artistName?: string;
  listeners: ChartRowListener[];
}

export interface GroupWeekView {
  week: Week;
  /** Índice da semana no grupo (0 = primeira semana fechada). */
  weekIndex: number;
  chart: GroupWeekChart;
  rows: ChartRow<GroupChartEntry>[];
}

const ALL_CATEGORIES: Category[] = ["artist", "track", "album"];

/**
 * Última semana do grupo com algum item no chart (decidido em 12/12/2026): as telas abrem nela,
 * e não numa semana mais nova que ficou vazia (sincronização pausada). -1 se nenhuma tem dados.
 */
export function latestGroupWeekWithData(group: Group, weeks: Week[] = listWeeksForGroup(group)): number {
  for (let i = weeks.length - 1; i >= 0; i--) {
    if (ALL_CATEGORIES.some((c) => (getGroupWeekChart(group.id, weeks[i].id, c)?.entries.length ?? 0) > 0)) return i;
  }
  return -1;
}

/** Semanas fechadas do grupo, da mais antiga para a mais recente. */
export function groupWeeks(group: Group): Week[] {
  return listWeeksForGroup(group);
}

/**
 * Resultado da leitura de uma semana:
 * - "ok": há chart para a semana e a categoria;
 * - "no-history": o grupo ainda não tem nenhuma semana fechada ("Poxa, nenhum dado");
 * - "unavailable": a semana fechou, mas o chart dela ainda não está disponível
 *   (histórico em processamento).
 */
export type GroupWeekResult =
  | { status: "ok"; view: GroupWeekView }
  | { status: "no-history" }
  | { status: "unavailable"; week: Week; weekIndex: number };

export function readGroupWeek(group: Group, weekId: string | null, category: Category): GroupWeekResult {
  const weeks = groupWeeks(group);
  if (weeks.length === 0) return { status: "no-history" };
  const found = weekId ? weeks.findIndex((w) => w.id === weekId) : -1;
  const weekIndex = found >= 0 ? found : weeks.length - 1;
  const week = weeks[weekIndex];
  const chart = getGroupWeekChart(group.id, week.id, category);
  if (!chart) return { status: "unavailable", week, weekIndex };

  const rows: ChartRow<GroupChartEntry>[] = [];
  for (const entry of visibleEntries(chart.entries, group.chartSize)) {
    const item = getItem(entry.itemId);
    if (!item) continue;
    rows.push({
      entry,
      item,
      name: item.name,
      artistName: item.artistName,
      listeners: entry.listeners
        .map((l) => ({ user: getUser(l.userId), plays: l.plays }))
        .filter((l): l is ChartRowListener => Boolean(l.user)),
    });
  }
  return { status: "ok", view: { week, weekIndex, chart, rows } };
}

/**
 * Plays do membro na semana: soma do ranking individual de artistas
 * (top 25), decidido em 27/11/2026 (regras › Plays da semana).
 * null = o membro não tem ranking nessa semana.
 */
export function memberWeekPlays(userId: string, weekId: string): number | null {
  const ranking = getUserWeeklyRanking(userId, weekId, "artist");
  if (!ranking) return null;
  return ranking.entries.reduce((sum, e) => sum + e.plays, 0);
}

export interface GroupSyncSummary {
  /** Sincronização mais recente entre os membros ativos. */
  lastSyncAt: string | null;
  /** Membros com sincronização em andamento. */
  syncing: User[];
}

/** Última sincronização e quem está sincronizando, para o topo do chart. */
export function groupSyncSummary(members: User[]): GroupSyncSummary {
  let lastSyncAt: string | null = null;
  const syncing: User[] = [];
  for (const u of members) {
    const at = "lastSyncAt" in u.lastfm ? u.lastfm.lastSyncAt : undefined;
    if (at && (!lastSyncAt || at > lastSyncAt)) lastSyncAt = at;
    if (u.lastfm.status === "syncing") syncing.push(u);
  }
  return { lastSyncAt, syncing };
}
