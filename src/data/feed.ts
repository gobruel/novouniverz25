"use client";

/**
 * Feed do grupo, atividade e interação nos itens do chart (Fase 3, lote B).
 * Lidos pelas funções do banco (só membros ativos), fora do banco em memória
 * principal: cada tela pede o que precisa e relê depois de uma ação.
 * Sem tempo real: o Feed relê ao abrir a aba.
 */
import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { AlmanacRecordId } from "@/domain/almanac";
import { FEED_LIMITS } from "@/domain/constants";
import type { ReactionCount } from "@/domain/feed-rules";
import type { Category, Group, GroupChartEntry } from "@/domain/types";
import { groupWeeks, readGroupWeek } from "./group-chart";
import { supabase } from "@/lib/supabase";

// ---------- Tipos ----------

export interface FeedPerson {
  id: string;
  handle: string | null;
  displayName: string;
  avatarColor: string;
  avatarUrl: string | null;
  removed: boolean;
}

export interface FeedItemRef {
  id: string;
  name: string;
  artistName: string | null;
  imageUrl: string | null;
}

export type FeedAttachment =
  | { kind: "item"; week: string; category: Category; item: FeedItemRef }
  /** Item do Almanaque (01/12/2026): o recorde é recalculado na tela. */
  | { kind: "almanac"; record: AlmanacRecordId; category: Category; item: FeedItemRef }
  | { kind: "spotify"; url: string; title: string | null; imageUrl: string | null; artist?: string | null };

export interface FeedPost {
  id: string;
  body: string;
  createdAt: string;
  editedAt: string | null;
  author: FeedPerson;
  attachment: FeedAttachment | null;
  reactions: ReactionCount[];
}

export type ActivityKind = "member-joined" | "member-left" | "chart-closed" | "item-comment";

export interface ActivityEvent {
  id: string;
  kind: ActivityKind;
  createdAt: string;
  /** Saída: "left", "removed" ou "account-deleted". */
  detail: string | null;
  week: string | null;
  category: Category | null;
  actor: FeedPerson | null;
  item: FeedItemRef | null;
  comment: string | null;
}

export interface ItemComment {
  id: string;
  body: string;
  createdAt: string;
  editedAt: string | null;
  author: FeedPerson;
}

export interface ItemInteractionData {
  reactions: ReactionCount[];
  comments: ItemComment[];
}

/** Por item: quantos comentários e reações (o balão de cada linha). */
export type InteractionCounts = Record<string, { comments: number; reactions: number }>;

/** "w-2026-11-20" → "2026-11-20" (o banco guarda a sexta como data). */
export const weekDate = (weekId: string) => weekId.replace(/^w-/, "");

// ---------- Cache por chave ----------

export type Resource<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

const cache = new Map<string, Resource<unknown>>();
const loaders = new Map<string, () => Promise<unknown>>();
const listeners = new Set<() => void>();
const LOADING: Resource<never> = { status: "loading" };

function emit() {
  listeners.forEach((l) => l());
}

async function loadOnce(key: string) {
  const load = loaders.get(key);
  if (!load) return;
  try {
    const data = await load();
    cache.set(key, { status: "ready", data });
  } catch {
    if (cache.get(key)?.status !== "ready") cache.set(key, { status: "error" });
  }
  emit();
}

const inFlight = new Map<string, Promise<void>>();
const again = new Set<string>();

/**
 * Relê uma chave. Erro numa releitura não apaga o que já está na tela.
 * Com uma leitura da mesma chave em andamento: `join` (abrir a tela, releitura
 * periódica) aproveita a que já está indo; sem `join` (depois de uma ação),
 * lê mais uma vez quando ela terminar, para trazer o que acabou de mudar.
 */
export function reload(key: string, { join = false }: { join?: boolean } = {}): Promise<void> {
  const cur = inFlight.get(key);
  if (cur) {
    if (!join) again.add(key);
    return cur;
  }
  const run = (async () => {
    do {
      again.delete(key);
      await loadOnce(key);
    } while (again.has(key));
    inFlight.delete(key);
  })();
  inFlight.set(key, run);
  return run;
}

/** Troca o valor na tela na hora (reação), antes da resposta do banco. */
export function patch<T>(key: string, fn: (data: T) => T) {
  const r = cache.get(key) as Resource<T> | undefined;
  if (r?.status !== "ready") return;
  cache.set(key, { status: "ready", data: fn(r.data) });
  emit();
}

// ---------- Releitura automática (09/12/2026) ----------

/** Quantas telas mostram cada chave agora. */
const watched = new Map<string, number>();
let refreshTimer: ReturnType<typeof setInterval> | null = null;

/** O Feed com "Carregar mais" aberto não é relido (a releitura traria só a primeira página). */
function canRefresh(key: string) {
  if (!key.startsWith("feed:")) return true;
  const r = cache.get(key) as Resource<{ posts: unknown[] }> | undefined;
  return r?.status !== "ready" || r.data.posts.length <= FEED_LIMITS.pageSize;
}

function refreshWatched() {
  if (document.visibilityState !== "visible") return;
  for (const key of watched.keys()) if (canRefresh(key)) void reload(key, { join: true });
}

function onVisible() {
  if (document.visibilityState === "visible") refreshWatched();
}

/** Relê as chaves na tela a cada FEED_LIMITS.refreshSeconds e ao voltar para a aba. */
function watch(key: string): () => void {
  watched.set(key, (watched.get(key) ?? 0) + 1);
  if (!refreshTimer) {
    refreshTimer = setInterval(refreshWatched, FEED_LIMITS.refreshSeconds * 1000);
    document.addEventListener("visibilitychange", onVisible);
  }
  return () => {
    const n = (watched.get(key) ?? 1) - 1;
    if (n > 0) watched.set(key, n);
    else watched.delete(key);
    if (watched.size === 0 && refreshTimer) {
      clearInterval(refreshTimer);
      refreshTimer = null;
      document.removeEventListener("visibilitychange", onVisible);
    }
  };
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

function useResource<T>(key: string | null, load: () => Promise<T>): Resource<T> & { retry: () => void } {
  useEffect(() => {
    if (!key) return;
    loaders.set(key, load);
    // Sempre relê ao montar (abrir a aba ou o painel) e depois sozinho, enquanto estiver na tela.
    void reload(key, { join: true });
    return watch(key);
    // A chave define o que carregar; load muda a cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const state = useSyncExternalStore(
    subscribe,
    () => (key ? ((cache.get(key) as Resource<T> | undefined) ?? LOADING) : LOADING),
    () => LOADING,
  );
  const retry = useCallback(() => {
    if (!key) return;
    cache.delete(key);
    emit();
    void reload(key);
  }, [key]);
  return { ...state, retry };
}

async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase().rpc(fn, args);
  if (error) throw error;
  return data as T;
}

// ---------- Chaves ----------

export const feedKey = (groupId: string) => `feed:${groupId}`;
export const activityKey = (groupId: string) => `activity:${groupId}`;
/** period: "" no chart semanal; o id do período no chart especial ("mensal-2026-11"). */
export const countsKey = (groupId: string, weekId: string, category: Category, period = "") => `counts:${groupId}:${weekId}:${period}:${category}`;
export const interactionKey = (groupId: string, weekId: string, category: Category, itemId: string, period = "") =>
  `item:${groupId}:${weekId}:${period}:${category}:${itemId}`;

// ---------- Leituras ----------

export interface FeedPage {
  posts: FeedPost[];
  /** Pode haver mais posts antigos. */
  hasMore: boolean;
}

export function useGroupFeed(groupId: string) {
  return useResource<FeedPage>(feedKey(groupId), async () => {
    const posts = await call<FeedPost[]>("group_feed", { p_group: groupId, p_limit: FEED_LIMITS.pageSize });
    return { posts, hasMore: posts.length === FEED_LIMITS.pageSize };
  });
}

/** "Carregar mais": posts anteriores ao último da tela. */
export async function loadMorePosts(groupId: string) {
  const key = feedKey(groupId);
  const r = cache.get(key) as Resource<FeedPage> | undefined;
  if (r?.status !== "ready" || r.data.posts.length === 0) return;
  const before = r.data.posts[r.data.posts.length - 1].createdAt;
  const older = await call<FeedPost[]>("group_feed", { p_group: groupId, p_before: before, p_limit: FEED_LIMITS.pageSize });
  patch<FeedPage>(key, (d) => ({ posts: [...d.posts, ...older.filter((p) => !d.posts.some((x) => x.id === p.id))], hasMore: older.length === FEED_LIMITS.pageSize }));
}

export function useGroupActivity(groupId: string) {
  return useResource<ActivityEvent[]>(activityKey(groupId), () => call("group_activity", { p_group: groupId }));
}

/** Contagem do balão; null quando não há grupo com interação (chart pessoal). */
export function useInteractionCounts(groupId: string | null, weekId: string | null, category: Category, period = "") {
  const key = groupId && weekId ? countsKey(groupId, weekId, category, period) : null;
  return useResource<InteractionCounts>(key, () =>
    call("week_interaction_counts", { p_group: groupId, p_week: weekDate(weekId ?? ""), p_category: category, p_period: period }),
  );
}

export function useItemInteraction(groupId: string, weekId: string, category: Category, itemId: string, period = "") {
  return useResource<ItemInteractionData>(interactionKey(groupId, weekId, category, itemId, period), () =>
    call("item_interaction", { p_group: groupId, p_week: weekDate(weekId), p_category: category, p_item: itemId, p_period: period }),
  );
}

// ---------- Card do item anexado ----------

export interface AttachedItemView {
  /** Semana #N no grupo (null: a semana não está entre as fechadas do grupo). */
  weekNumber: number | null;
  /** Linha do item no chart daquela semana (null: chart indisponível ou item fora do top). */
  entry: GroupChartEntry | null;
}

/** Posição, movimento e números do item no chart da semana do post (lidos do chart já carregado). */
export function attachedItemView(group: Group, attachment: Extract<FeedAttachment, { kind: "item" }>): AttachedItemView {
  const weekId = `w-${attachment.week}`;
  const weeks = groupWeeks(group);
  const index = weeks.findIndex((w) => w.id === weekId);
  if (index < 0) return { weekNumber: null, entry: null };
  const result = readGroupWeek(group, weekId, attachment.category);
  const row = result.status === "ok" ? result.view.rows.find((r) => r.item.id === attachment.item.id) : undefined;
  return { weekNumber: index + 1, entry: row?.entry ?? null };
}
