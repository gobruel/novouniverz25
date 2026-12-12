"use client";

/**
 * Estatísticas do grupo (Fase 3, lote C): Maiores ouvintes, Ouvinte do momento,
 * Match do grupo e Mix de gêneros. As regras ficam em domain/group-stats; aqui
 * se juntam os dados. Contam os membros ativos agora (os rankings de ex-membros
 * não são legíveis pelas regras de acesso).
 */
import { useEffect, useState } from "react";
import { activeMembers } from "@/domain/group-rules";
import { genreMix, genreShift, groupMatch, mergeRankings, momentArtist, topListeners, type GenreCount, type GenreId, type GroupMatch } from "@/domain/group-stats";
import type { Category, Group, MusicItem, User, UserRankingEntry, Week } from "@/domain/types";
import { GENRES } from "./genres";
import { groupWeeks, memberWeekPlays, readGroupWeek } from "./group-chart";
import { ensureRankings } from "./remote-store";
import { getDb } from "./store";
import { getItem, getUser, getUserWeeklyRanking } from "./repository";

const CATEGORIES: Category[] = ["artist", "track", "album"];
const ORDER: GenreId[] = GENRES.map((g) => g.id);

/** Membros ativos com dados na semana (pelo índice leve). */
function membersWithData(group: Group, weekId: string): string[] {
  const { rankingIndex } = getDb().catalog;
  return activeMembers(group)
    .map((m) => m.userId)
    .filter((u) => rankingIndex.some((r) => r.userId === u && r.weekId === weekId && r.hasData));
}

const loaded = (userId: string, weekId: string) => getDb().catalog.rankings.some((r) => r.userId === userId && r.weekId === weekId);

/**
 * Garante as posições de todos os membros com dados na semana (a leitura inicial
 * só traz a última semana dos outros). "loading" até chegarem.
 */
export function useWeekRankings(group: Group, weekIds: string[]): "loading" | "ready" | "error" {
  const missing = weekIds.map((w) => ({ w, users: membersWithData(group, w).filter((u) => !loaded(u, w)) })).filter((m) => m.users.length);
  const key = missing.map((m) => `${m.w}|${m.users.join(",")}`).join(";");
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    if (!key) return;
    ensureRankings(missing.flatMap((m) => m.users.map((userId) => ({ userId, weekId: m.w })))).catch(() => setFailed(key));
    // missing vem de key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (!key) return "ready";
  return failed === key ? "error" : "loading";
}

/** Ranking do membro no período: plays somados das semanas (uma semana = o ranking dela). */
function ranking(userId: string, weekIds: string[]): Record<Category, UserRankingEntry[]> {
  return Object.fromEntries(
    CATEGORIES.map((c) => [c, mergeRankings(weekIds.map((w) => getUserWeeklyRanking(userId, w, c)?.entries ?? []), 25, getItem)]),
  ) as Record<Category, UserRankingEntry[]>;
}

export interface ListenerView {
  user: User;
  plays: number;
}

/** Maiores ouvintes das semanas (top 3; plays somados). */
export function weekTopListeners(group: Group, weekIds: string[]): ListenerView[] {
  const list = activeMembers(group).map((m) => {
    const user = getUser(m.userId);
    const plays = weekIds.map((w) => memberWeekPlays(m.userId, w)).filter((p): p is number => p !== null);
    return { userId: m.userId, name: user?.displayName ?? "", plays: plays.length ? plays.reduce((a, b) => a + b, 0) : null };
  });
  return topListeners(list)
    .map((l) => ({ user: getUser(l.userId), plays: l.plays }))
    .filter((l): l is ListenerView => Boolean(l.user));
}

/** Match do grupo nas semanas (null: menos de 2 membros com dados). */
export function weekGroupMatch(group: Group, weekIds: string[]): GroupMatch | null {
  const users = [...new Set(weekIds.flatMap((w) => membersWithData(group, w)))];
  return groupMatch(users.map((userId) => ({ userId, ranking: ranking(userId, weekIds) })));
}

/** Mix de gêneros dos itens do chart da semana (null: chart indisponível). */
export function weekGenreMix(group: Group, weekId: string, category: Category): { mix: GenreCount[]; unknown: number } | null {
  const r = readGroupWeek(group, weekId, category);
  if (r.status !== "ok") return null;
  return itemsGenreMix(r.view.rows.map((row) => row.item));
}

/** Mix de gêneros de uma lista de itens (ex.: o chart especial). */
export function itemsGenreMix(items: MusicItem[]): { mix: GenreCount[]; unknown: number } {
  const genres = items.map((i) => i.genre);
  return { mix: genreMix(genres, ORDER), unknown: genres.filter((g) => !g).length };
}

export interface ListenerOfMoment {
  week: Week;
  user: User;
  /** Soma do top 25 de artistas da pessoa na semana. */
  weekPlays: number;
  artist: MusicItem;
  artistPlays: number;
  /** Quanto o artista pesou na semana da pessoa (0–100). */
  share: number;
}

/** Ouvinte do momento (Dashboard): o #1 dos Maiores ouvintes da semana do resumo (a última fechada com chart). */
export function listenerOfMoment(group: Group, week: Week): ListenerOfMoment | null {
  const [first] = weekTopListeners(group, [week.id]);
  if (!first) return null;
  const top = momentArtist(getUserWeeklyRanking(first.user.id, week.id, "artist")?.entries ?? []);
  const artist = top ? getItem(top.itemId) : undefined;
  if (!top || !artist) return null;
  return { week, user: first.user, weekPlays: first.plays, artist, artistPlays: top.plays, share: top.share };
}

/** Frase de gênero do Dashboard: o gênero #1 dos artistas da semana do resumo e a mudança desde a anterior. */
export function weekGenreShift(group: Group, week: Week): { genre: GenreId; delta: number | null } | null {
  const weeks = groupWeeks(group);
  const i = weeks.findIndex((w) => w.id === week.id);
  const now = weekGenreMix(group, week.id, "artist");
  const before = i > 0 ? weekGenreMix(group, weeks[i - 1].id, "artist") : null;
  return now ? genreShift(now.mix, before?.mix ?? null) : null;
}
