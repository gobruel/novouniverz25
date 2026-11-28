"use client";

/**
 * Estatísticas do grupo (Fase 3, lote C): Maiores ouvintes, Ouvinte do momento,
 * Match do grupo e Mix de gêneros. As regras ficam em domain/group-stats; aqui
 * se juntam os dados. Contam os membros ativos agora (os rankings de ex-membros
 * não são legíveis pelas regras de acesso).
 */
import { useEffect, useState } from "react";
import { activeMembers } from "@/domain/group-rules";
import { genreMix, genreShift, groupMatch, momentArtist, topListeners, type GenreCount, type GenreId, type GroupMatch } from "@/domain/group-stats";
import type { Category, Group, MusicItem, User, UserRankingEntry, Week } from "@/domain/types";
import { GENRES } from "./genres";
import { groupWeeks, memberWeekPlays, readGroupWeek } from "./group-chart";
import { ensureWeekRankings } from "./remote-store";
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
export function useWeekRankings(group: Group, weekId: string | null): "loading" | "ready" | "error" {
  const missing = weekId ? membersWithData(group, weekId).filter((u) => !loaded(u, weekId)) : [];
  const key = weekId && missing.length ? `${weekId}|${missing.join(",")}` : "";
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    if (!key || !weekId) return;
    ensureWeekRankings(missing, weekId).catch(() => setFailed(key));
    // missing vem de key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (!weekId || !key) return "ready";
  return failed === key ? "error" : "loading";
}

function ranking(userId: string, weekId: string): Record<Category, UserRankingEntry[]> {
  return Object.fromEntries(CATEGORIES.map((c) => [c, getUserWeeklyRanking(userId, weekId, c)?.entries ?? []])) as Record<Category, UserRankingEntry[]>;
}

export interface ListenerView {
  user: User;
  plays: number;
}

/** Maiores ouvintes da semana (top 3). */
export function weekTopListeners(group: Group, weekId: string): ListenerView[] {
  const list = activeMembers(group).map((m) => {
    const user = getUser(m.userId);
    return { userId: m.userId, name: user?.displayName ?? "", plays: memberWeekPlays(m.userId, weekId) };
  });
  return topListeners(list)
    .map((l) => ({ user: getUser(l.userId), plays: l.plays }))
    .filter((l): l is ListenerView => Boolean(l.user));
}

/** Match do grupo na semana (null: menos de 2 membros com dados). */
export function weekGroupMatch(group: Group, weekId: string): GroupMatch | null {
  return groupMatch(membersWithData(group, weekId).map((userId) => ({ userId, ranking: ranking(userId, weekId) })));
}

/** Mix de gêneros dos itens do chart da semana (null: chart indisponível). */
export function weekGenreMix(group: Group, weekId: string, category: Category): { mix: GenreCount[]; unknown: number } | null {
  const r = readGroupWeek(group, weekId, category);
  if (r.status !== "ok") return null;
  const genres = r.view.rows.map((row) => row.item.genre);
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
  const [first] = weekTopListeners(group, week.id);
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
