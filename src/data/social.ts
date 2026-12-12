/**
 * Monta o que a aba Amigos e o perfil visitado exibem. As regras ficam em
 * domain/social-rules; aqui só se juntam os dados.
 */
import { useEffect, useState } from "react";
import { ensureRankings } from "./remote-store";
import { blockStatus, canViewProfile, commonItems, friendMatch, friendStatus, sharedGroups, type BlockStatus, type FriendStatus } from "@/domain/social-rules";
import { canSendFriendRequest, showInSuggestions } from "@/domain/privacy-rules";
import type { Category, Group, MusicItem, User, UserRankingEntry, Week } from "@/domain/types";
import { personalWeeks, profileSummary, type ProfileSummary } from "./personal-chart";
import {
  getBlockState,
  getItem,
  getUser,
  getUserByHandle,
  getUserWeeklyRanking,
  listAllGroups,
  listClosedWeeks,
  listFriendships,
} from "./repository";

const CATEGORIES: Category[] = ["artist", "track", "album"];

export interface FriendView {
  user: User;
  /** Amizade aceita: desde quando. Pedido: quando foi feito. */
  since: string;
  friendshipId: string;
}

export interface FriendLists {
  friends: FriendView[];
  incoming: FriendView[];
  outgoing: FriendView[];
}

export function friendLists(userId: string): FriendLists {
  const lists: FriendLists = { friends: [], incoming: [], outgoing: [] };
  for (const f of listFriendships()) {
    if (f.requesterId !== userId && f.addresseeId !== userId) continue;
    const other = getUser(f.requesterId === userId ? f.addresseeId : f.requesterId);
    if (!other || other.removed) continue;
    if (f.status === "accepted") lists.friends.push({ user: other, since: f.acceptedAt ?? f.createdAt, friendshipId: f.id });
    else if (f.requesterId === userId) lists.outgoing.push({ user: other, since: f.createdAt, friendshipId: f.id });
    else lists.incoming.push({ user: other, since: f.createdAt, friendshipId: f.id });
  }
  const byName = (a: FriendView, b: FriendView) => a.user.displayName.localeCompare(b.user.displayName, "pt-BR");
  lists.friends.sort(byName);
  return lists;
}

export interface TopListEntry {
  item: MusicItem;
  position: number;
  plays: number;
}

export interface TopFive {
  week: Week | null;
  lists: Record<Category, TopListEntry[]>;
}

/** Top 5 de cada categoria na última semana com dados da pessoa. */
export function topFive(user: User): TopFive {
  const summary = profileSummary(user);
  const lists = { artist: [], track: [], album: [] } as Record<Category, TopListEntry[]>;
  if (summary.week) {
    for (const c of CATEGORIES) {
      lists[c] = (getUserWeeklyRanking(user.id, summary.week.id, c)?.entries ?? [])
        .filter((e) => e.position <= 5)
        .map((e) => ({ item: getItem(e.itemId), position: e.position, plays: e.plays }))
        .filter((e): e is TopListEntry => Boolean(e.item));
    }
  }
  return { week: summary.week, lists };
}

export interface MatchView {
  percent: number;
  week: Week;
}

/** Match na última semana fechada em que as duas pessoas têm dados. */
export function matchBetween(aId: string, bId: string): MatchView | null {
  const ranking = (userId: string, weekId: string) =>
    Object.fromEntries(CATEGORIES.map((c) => [c, getUserWeeklyRanking(userId, weekId, c)?.entries ?? []])) as Record<
      Category,
      UserRankingEntry[]
    >;
  const hasData = (r: Record<Category, UserRankingEntry[]>) => CATEGORIES.some((c) => r[c].length > 0);
  const weeks = listClosedWeeks();
  for (let i = weeks.length - 1; i >= 0; i--) {
    const a = ranking(aId, weeks[i].id);
    const b = ranking(bId, weeks[i].id);
    if (hasData(a) && hasData(b)) return { percent: friendMatch(a, b), week: weeks[i] };
  }
  return null;
}

export type VisitedProfileResult =
  | { status: "not-found" }
  | { status: "self" }
  | { status: "restricted"; user: User; friend: FriendStatus; friendshipId?: string; block: BlockStatus; canRequest: boolean }
  | {
      status: "ok";
      user: User;
      friend: FriendStatus;
      friendshipId?: string;
      block: BlockStatus;
      canRequest: boolean;
      summary: ProfileSummary;
      top: TopFive;
      hasHistory: boolean;
      shared: Group[];
      match: MatchView | null;
    };

export function readVisitedProfile(viewerId: string, handle: string): VisitedProfileResult {
  const user = getUserByHandle(handle);
  if (!user) return { status: "not-found" };
  if (user.id === viewerId) return { status: "self" };
  const all = listFriendships();
  const groups = listAllGroups();
  const friend = friendStatus(all, viewerId, user.id);
  const friendshipId = all.find(
    (f) => (f.requesterId === viewerId && f.addresseeId === user.id) || (f.requesterId === user.id && f.addresseeId === viewerId),
  )?.id;
  const blocks = getBlockState();
  const block = blockStatus(blocks, user.id);
  const shared = sharedGroups(groups, viewerId, user.id);
  const canRequest = canSendFriendRequest(user.privacy, shared.length > 0);
  if (!canViewProfile(groups, all, viewerId, user.id, blocks)) return { status: "restricted", user, friend, friendshipId, block, canRequest };
  return {
    status: "ok",
    user,
    friend,
    friendshipId,
    block,
    canRequest,
    summary: profileSummary(user),
    top: topFive(user),
    hasHistory: personalWeeks(user.id).length > 0,
    shared,
    match: matchBetween(viewerId, user.id),
  };
}

/** Link do perfil visitado. */
export function profileHref(user: Pick<User, "handle">) {
  return `/perfil/${encodeURIComponent(user.handle)}`;
}

export interface PersonCandidate {
  user: User;
  friend: FriendStatus;
  friendshipId?: string;
  shared: Group[];
  block: BlockStatus;
  /** A privacidade da pessoa deixa mandar um pedido novo? */
  canRequest: boolean;
}

function candidate(viewerId: string, user: User): PersonCandidate {
  const all = listFriendships();
  const f = all.find(
    (x) => (x.requesterId === viewerId && x.addresseeId === user.id) || (x.requesterId === user.id && x.addresseeId === viewerId),
  );
  const shared = sharedGroups(listAllGroups(), viewerId, user.id);
  return {
    user,
    friend: friendStatus(all, viewerId, user.id),
    friendshipId: f?.id,
    shared,
    block: blockStatus(getBlockState(), user.id),
    canRequest: canSendFriendRequest(user.privacy, shared.length > 0),
  };
}

/**
 * Encontrar amigos (decidido em 27/11/2026): só pelo @ completo, para não
 * listar quem tem conta. Devolve null quando o @ não existe.
 */
export function findPersonByHandle(viewerId: string, handle: string): PersonCandidate | null {
  const user = getUserByHandle(handle);
  return user ? candidate(viewerId, user) : null;
}

/** Sugestões: quem divide um grupo ativo com você e ainda não é amigo nem tem pedido (nem bloqueio, em qualquer direção), menos quem desligou "Aparecer em Dos seus grupos". */
export function friendSuggestions(viewerId: string): PersonCandidate[] {
  const seen = new Set<string>();
  const out: PersonCandidate[] = [];
  for (const g of listAllGroups()) {
    const ids = g.memberships.filter((m) => !m.leftAt).map((m) => m.userId);
    if (!ids.includes(viewerId)) continue;
    for (const id of ids) {
      if (id === viewerId || seen.has(id)) continue;
      seen.add(id);
      const user = getUser(id);
      if (!user || user.removed || !showInSuggestions(user.privacy)) continue;
      const c = candidate(viewerId, user);
      if (c.friend === "none" && c.block === "none") out.push(c);
    }
  }
  return out.sort((a, b) => b.shared.length - a.shared.length || a.user.displayName.localeCompare(b.user.displayName, "pt-BR"));
}

export interface MatchCompare {
  /** Últimas 5 semanas fechadas, da mais antiga para a mais nova; `null` quando um dos dois não tem dados. */
  history: { week: Week; percent: number | null }[];
  /** Itens em comum na semana mais recente com dados dos dois. */
  common: Record<Category, string[]> | null;
}

function weekRanking(userId: string, weekId: string) {
  return Object.fromEntries(CATEGORIES.map((c) => [c, getUserWeeklyRanking(userId, weekId, c)?.entries ?? []])) as Record<Category, UserRankingEntry[]>;
}

/** Comparar (decidido em 29/11/2026): Match nas últimas 5 semanas e o que os dois têm em comum. */
export function compareWith(aId: string, bId: string, weeks = 5): MatchCompare {
  const has = (r: Record<Category, UserRankingEntry[]>) => CATEGORIES.some((c) => r[c].length > 0);
  const last = listClosedWeeks().slice(-weeks);
  let common: MatchCompare["common"] = null;
  const history = last.map((week) => {
    const a = weekRanking(aId, week.id);
    const b = weekRanking(bId, week.id);
    if (!has(a) || !has(b)) return { week, percent: null };
    common = commonItems(a, b);
    return { week, percent: friendMatch(a, b) };
  });
  return { history, common };
}

/** Carrega sob demanda os charts das duas pessoas nas últimas `weeks` semanas. */
export function useCompareData(aId: string, bId: string, open: boolean, weeks = 5): "loading" | "ready" | "error" {
  const ids = listClosedWeeks().slice(-weeks).map((w) => w.id);
  const key = open ? `${aId}|${bId}|${ids.join(",")}` : "";
  const [state, setState] = useState<{ key: string; status: "ready" | "error" } | null>(null);
  useEffect(() => {
    if (!key) return;
    let alive = true;
    ensureRankings(ids.flatMap((w) => [aId, bId].map((userId) => ({ userId, weekId: w }))))
      .then(() => alive && setState({ key, status: "ready" }))
      .catch(() => alive && setState({ key, status: "error" }));
    return () => {
      alive = false;
    };
    // ids, aId e bId vêm de key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state?.key === key ? state.status : "loading";
}
