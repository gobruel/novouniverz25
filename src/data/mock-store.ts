/**
 * Banco em memória que as telas leem (pelo repository).
 *
 * - Modo simulado (Parte A): começa com uma cópia da fixture e guarda as
 *   alterações (grupos criados, entradas, "Iniciar grupo", amizades, perfil,
 *   sessão) no localStorage, para sobreviverem à navegação.
 * - Modo Supabase: guarda o que a pessoa logada pode ver no banco real,
 *   carregado por data/remote-store.ts com as regras de acesso aplicadas.
 *   Fica "carregando" (versão -1) até a primeira leitura.
 *
 * Só o repository, os serviços e o remote-store usam este módulo.
 */
import type { Friendship, Group, MusicItem, User, UserWeeklyRanking, Week } from "@/domain/types";
import type { StoredGroupChart } from "@/domain/stored-charts";
import { isSupabaseMode } from "@/lib/supabase";
import { friendships } from "./fixtures/friendships";
import { groups } from "./fixtures/groups";
import { items } from "./fixtures/items";
import { syncFailures, userWeeklyRankings, type SyncFailure } from "./fixtures/rankings";
import { users } from "./fixtures/users";
import { weeks } from "./fixtures/weeks";

export interface MockSession {
  /** Usuário logado (no modo simulado, o escolhido em "Ver como"). */
  userId: string | null;
  /** Grupo principal escolhido por usuário. */
  primaryGroupByUser: Record<string, string>;
}

/** Quem tem dados em que semana (o índice leve; as posições podem não estar carregadas). */
export interface RankingIndexEntry {
  userId: string;
  weekId: string;
  hasData: boolean;
}

/** Itens, semanas e rankings: só leitura para o app (no Supabase, só o servidor grava). */
export interface Catalog {
  items: MusicItem[];
  weeks: Week[];
  rankings: UserWeeklyRanking[];
  /**
   * No Supabase: o índice de todas as semanas com dados de quem a pessoa vê,
   * mesmo quando as posições não foram carregadas (carregamento sob demanda).
   * Na simulação: ausente (tudo está em `rankings`).
   */
  rankingIndex?: RankingIndexEntry[];
  syncFailures: SyncFailure[];
  /** Charts gravados e congelados pelo servidor (grupos iniciados). A simulação não tem. */
  storedCharts: StoredGroupChart[];
  /** Semanas em fechamento (a rotina ainda espera alguém). A simulação não tem. */
  closingWeeks: Week[];
}

export interface MockDb {
  groups: Group[];
  users: User[];
  friendships: Friendship[];
  session: MockSession;
  catalog: Catalog;
}

/** v2: amizades, e-mail e novos usuários (dados v1 salvos são descartados). */
const STORAGE_KEY = "univer25.mock.v2";

/** Sem login, a simulação abre como Gabriel. */
export const DEFAULT_SIMULATED_USER = "u-gabriel";

function fixtureCatalog(): Catalog {
  return { items, weeks, rankings: userWeeklyRankings, syncFailures, storedCharts: [], closingWeeks: [] };
}

function seed(): MockDb {
  return {
    ...structuredClone({ groups, users, friendships, session: { userId: null, primaryGroupByUser: {} } }),
    catalog: fixtureCatalog(),
  };
}

function emptyDb(): MockDb {
  return {
    groups: [],
    users: [],
    friendships: [],
    session: { userId: null, primaryGroupByUser: {} },
    catalog: { items: [], weeks: [], rankings: [], syncFailures: [], storedCharts: [], closingWeeks: [] },
  };
}

let db: MockDb = isSupabaseMode ? emptyDb() : seed();
let version = isSupabaseMode ? -1 : 0;
let loaded = isSupabaseMode;
const listeners = new Set<() => void>();

function persist() {
  if (isSupabaseMode) return;
  try {
    // O catálogo vem sempre da fixture; não precisa ir para o localStorage.
    const saved: Partial<MockDb> = { ...db };
    delete saved.catalog;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // Sem localStorage: a alteração vale só até recarregar a página.
  }
}

function notify() {
  version++;
  listeners.forEach((l) => l());
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) db = { ...(JSON.parse(raw) as Omit<MockDb, "catalog">), catalog: fixtureCatalog() };
  } catch {
    db = seed();
  }
  version++;
}

export function getDb(): MockDb {
  load();
  return db;
}

export function updateDb(change: (current: MockDb) => MockDb) {
  db = change(getDb());
  persist();
  notify();
}

/** Modo Supabase: troca o banco inteiro pela leitura mais recente. */
export function replaceDb(next: MockDb) {
  db = next;
  if (version < 0) version = 0;
  notify();
}

/** Volta para a fixture original (botão do modo simulado). */
export function resetDb() {
  const session = getDb().session;
  db = { ...seed(), session };
  persist();
  notify();
}

export function subscribeDb(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Versão do banco (muda a cada alteração); carrega o localStorage na primeira leitura. */
export function getDbVersion() {
  load();
  return version;
}
