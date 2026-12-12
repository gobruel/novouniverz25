"use client";

/**
 * Conquistas do grupo e do perfil a partir dos charts fechados já carregados
 * (regra pura em domain/achievements). Aqui só se junta e se formata.
 */
import { groupAchievements, holders, type AchievementId, type AchievementWeek, type FeedTotals, type MemberAchievements } from "@/domain/achievements";
import { supabase } from "@/lib/supabase";
import { visibleEntries } from "@/domain/chart-view";
import { ACHIEVEMENT_GOALS } from "@/domain/constants";
import { mainArtistName, nameKey } from "@/domain/item-identity";
import type { Category, Group, User, Week } from "@/domain/types";
import { formatNumericDay } from "@/lib/format";
import { useEffect, useState } from "react";
import { ensureRankings } from "./remote-store";
import { getDb } from "./store";
import { getGroupWeekChart, getItem, getUser, getUserWeeklyRanking, listActiveMembers, listGroupsForUser, listWeeksForGroup } from "./repository";

export interface AchievementInfo {
  id: AchievementId;
  title: string;
  description: string;
  /** Símbolo curto do carimbo. */
  mark: string;
}

/** Nomes e textos (regras › Conquistas › Lista proposta). */
export const ACHIEVEMENTS: AchievementInfo[] = [
  { id: "debutou", title: "Debutou!", description: "Um item seu estreia no chart do grupo.", mark: "★" },
  { id: "primeiro-1", title: "Primeiro #1", description: "Um item seu chega ao #1.", mark: "#1" },
  { id: "hitmaker", title: "Hitmaker", description: "Itens seus diferentes que chegaram ao #1.", mark: "♫" },
  { id: "lock", title: "#1 Lock", description: "O mesmo item seu em #1 por semanas seguidas.", mark: "🔒" },
  { id: "pak", title: "Perfect All Kill", description: "Artista, música e álbum do mesmo artista em #1 na mesma semana, os três seus.", mark: "PAK" },
  { id: "top10", title: "Top 10 de carteirinha", description: "Entradas suas no top 10 (cada item, cada semana).", mark: "10" },
  { id: "voz-solo", title: "Voz solo", description: "Item no top 10 em que você é o único ouvinte.", mark: "1×" },
  { id: "tendencia", title: "Lançador de tendência", description: "Você era o único ouvinte na estreia de um item e, depois, outros membros passaram a ouvi-lo.", mark: "↗" },
  { id: "ecletico", title: "Eclético", description: "Gêneros diferentes entre os seus artistas do top 25 numa semana.", mark: "◐" },
  { id: "maratona", title: "Maratona", description: "Plays seus no top 25 de uma semana.", mark: "∑" },
  { id: "presenca", title: "Presença", description: "Semanas seguidas com seus dados no chart do grupo.", mark: "✓" },
  { id: "veterano", title: "Veterano", description: "Semanas no grupo com dados.", mark: "V" },
  { id: "puxa-conversa", title: "Puxa-conversa", description: "Posts seus no Feed do grupo.", mark: "✎" },
  { id: "comentarista", title: "Comentarista", description: "Comentários seus no Feed e nos itens.", mark: "💬" },
  { id: "querido", title: "Querido do grupo", description: "Reações recebidas nos seus posts e comentários.", mark: "♥" },
];


export const isMilestone = (id: AchievementId) => ACHIEVEMENT_GOALS[id].length === 1;
export const achievementInfo = (id: AchievementId) => ACHIEVEMENTS.find((a) => a.id === id)!;

const CATS: Category[] = ["artist", "track", "album"];

function closedWeeks(group: Group): Week[] {
  return listWeeksForGroup(group).filter((w) => getGroupWeekChart(group.id, w.id, "artist")?.status === "closed");
}

/** Semanas fechadas do grupo. */
export function achievementWeekIds(group: Group): string[] {
  return closedWeeks(group).map((w) => w.id);
}

function artistKey(itemId: string): string | undefined {
  const item = getItem(itemId);
  if (!item) return undefined;
  return nameKey(mainArtistName(item.category === "artist" ? item.name : (item.artistName ?? "")));
}

function weeksOf(group: Group, members: string[]): AchievementWeek[] {
  const { rankingIndex } = getDb().catalog;
  return closedWeeks(group).map((w) => {
    const chart = (c: Category) =>
      visibleEntries(getGroupWeekChart(group.id, w.id, c)?.entries ?? [], group.chartSize).map((e) => ({
        itemId: e.itemId,
        position: e.position,
        listeners: e.listeners.map((l) => l.userId),
      }));
    const withData = members.filter((u) => rankingIndex.some((r) => r.userId === u && r.weekId === w.id && r.hasData));
    const genres: AchievementWeek["genres"] = {};
    const plays: AchievementWeek["plays"] = {};
    for (const u of withData) {
      const artists = getUserWeeklyRanking(u, w.id, "artist")?.entries ?? [];
      genres[u] = artists.map((e) => getItem(e.itemId)?.genre ?? null);
      plays[u] = artists.reduce((s, e) => s + e.plays, 0);
    }
    const [artist, track, album] = CATS.map(chart);
    return { weekId: w.id, artist, track, album, withData, genres, plays };
  });
}

export interface GroupAchievementsView {
  members: (MemberAchievements & { user: User; rank: number })[];
  /** Por conquista: quantos membros têm. */
  holders: Record<AchievementId, number>;
  memberCount: number;
  weekLabel: (weekId: string) => string;
}

function weekLabeler(group: Group) {
  const index = new Map(listWeeksForGroup(group).map((w, i) => [w.id, `S${i + 1} · ${formatNumericDay(w.end)}`]));
  return (id: string) => index.get(id) ?? id;
}

export function readGroupAchievements(group: Group): GroupAchievementsView | null {
  const ids = listActiveMembers(group).map((u) => u.id);
  const weeks = weeksOf(group, ids);
  if (weeks.length === 0) return null;
  const all = groupAchievements(weeks, ids, artistKey, feedCache.get(group.id) ?? {});
  return {
    members: all.flatMap((m, i) => {
      const user = getUser(m.userId);
      return user ? [{ ...m, user, rank: i + 1 }] : [];
    }),
    holders: Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, holders(all, a.id)])) as Record<AchievementId, number>,
    memberCount: ids.length,
    weekLabel: weekLabeler(group),
  };
}

export interface LatestAchievement {
  id: AchievementId;
  tier: number;
  weekId: string;
  /** Fim da semana, para ordenar e mostrar. */
  date: string;
  group: Group;
}

/** Últimas conquistas ganhas pela pessoa, em todos os grupos (perfil). */
export function readLatestAchievements(userId: string, limit = 8): LatestAchievement[] {
  const out: LatestAchievement[] = [];
  for (const group of listGroupsForUser(userId)) {
    const view = readGroupAchievements(group);
    const me = view?.members.find((m) => m.userId === userId);
    if (!me) continue;
    const end = new Map(listWeeksForGroup(group).map((w) => [w.id, w.end]));
    for (const p of me.list)
      for (const e of p.earned) if (e.weekId) out.push({ id: p.id, tier: e.tier, weekId: e.weekId, date: end.get(e.weekId) ?? "", group });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date) || b.tier - a.tier).slice(0, limit);
}


/**
 * Garante as posições (top 25) de todos os membros com dados em todas as semanas
 * fechadas dos grupos (Eclético e Maratona usam o top 25 de cada um).
 */
export function useAchievementRankings(groups: Group[]): "loading" | "ready" | "error" {
  const { rankingIndex, rankings } = getDb().catalog;
  const loaded = (u: string, w: string) => rankings.some((r) => r.userId === u && r.weekId === w);
  const missing = new Map<string, Set<string>>();
  for (const g of groups) {
    const ids = listActiveMembers(g).map((u) => u.id);
    for (const w of achievementWeekIds(g))
      for (const u of ids)
        if (!loaded(u, w) && rankingIndex.some((r) => r.userId === u && r.weekId === w && r.hasData)) missing.set(w, (missing.get(w) ?? new Set()).add(u));
  }
  const key = [...missing].map(([w, us]) => `${w}|${[...us].sort().join(",")}`).sort().join(";");
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    if (!key) return;
    ensureRankings([...missing].flatMap(([w, us]) => [...us].map((userId) => ({ userId, weekId: w })))).catch(() => setFailed(key));
    // missing vem de key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (!key) return "ready";
  return failed === key ? "error" : "loading";
}

/** Totais do Feed por grupo (posts, comentários e reações recebidas), lidos do banco. */
const feedCache = new Map<string, Record<string, FeedTotals>>();
/** Leitura em andamento por grupo: duas partes da tela pedindo juntas viram um pedido só. */
const feedLoads = new Map<string, Promise<void>>();

function loadFeedTotals(groupId: string): Promise<void> {
  const cur = feedLoads.get(groupId);
  if (cur) return cur;
  const load = (async () => {
    const { data, error } = await supabase().rpc("achievement_feed_totals", { p_group: groupId });
    if (error) throw error;
    const raw = (data ?? {}) as Record<string, { posts: number; comments: number; reactions: number }>;
    feedCache.set(groupId, Object.fromEntries(Object.entries(raw).map(([u, t]) => [u, { posts: t.posts, comments: t.comments, reactionsReceived: t.reactions }])));
  })().finally(() => feedLoads.delete(groupId));
  feedLoads.set(groupId, load);
  return load;
}

export function useFeedTotals(groups: Group[]): "loading" | "ready" | "error" {
  const key = groups.map((g) => g.id).sort().join(",");
  const [state, setState] = useState<{ key: string; status: "ready" | "error" } | null>(null);
  useEffect(() => {
    let alive = true;
    const missing = groups.filter((g) => !feedCache.has(g.id));
    Promise.all(missing.map((g) => loadFeedTotals(g.id))).then(
      () => alive && setState({ key, status: "ready" }),
      () => alive && setState({ key, status: "error" }),
    );
    return () => {
      alive = false;
    };
    // groups vem de key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (groups.every((g) => feedCache.has(g.id))) return "ready";
  return state?.key === key ? state.status : "loading";
}
