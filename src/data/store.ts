/**
 * Banco em memória que as telas leem (pelo repository): o que a pessoa logada
 * pode ver no Supabase, carregado por data/remote-store.ts com as regras de
 * acesso aplicadas. Fica "carregando" (versão -1) até a primeira leitura.
 *
 * Só o repository, os serviços e o remote-store usam este módulo.
 */
import type { Friendship, Group, MusicItem, User, UserWeeklyRanking, Week } from "@/domain/types";
import type { StoredGroupChart } from "@/domain/stored-charts";

/** Semana de uma pessoa cuja sincronização falhou (sem ranking). */
export interface SyncFailure {
  userId: string;
  weekId: string;
  failure: "temporary" | "permanent";
}

export interface Session {
  /** Usuário logado ("" ou null = visitante). */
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
  /** Índice de todas as semanas com dados de quem a pessoa vê, mesmo quando as posições não foram carregadas (carregamento sob demanda). */
  rankingIndex: RankingIndexEntry[];
  syncFailures: SyncFailure[];
  /** Charts gravados e congelados pelo servidor (grupos iniciados). */
  storedCharts: StoredGroupChart[];
  /** Semanas em fechamento (a rotina ainda espera alguém). */
  closingWeeks: Week[];
}

/** Bloqueios de quem está logado: quem eu bloqueei (com nome, para a lista) e quem me bloqueou (só o id). */
export interface Blocks {
  blocked: { user: User; since: string }[];
  blockedBy: string[];
}

export interface AppDb {
  groups: Group[];
  users: User[];
  friendships: Friendship[];
  blocks: Blocks;
  session: Session;
  catalog: Catalog;
}

function emptyDb(): AppDb {
  return {
    groups: [],
    users: [],
    friendships: [],
    blocks: { blocked: [], blockedBy: [] },
    session: { userId: null, primaryGroupByUser: {} },
    catalog: { items: [], weeks: [], rankingIndex: [], rankings: [], syncFailures: [], storedCharts: [], closingWeeks: [] },
  };
}

let db: AppDb = emptyDb();
let version = -1;
const listeners = new Set<() => void>();

export function getDb(): AppDb {
  return db;
}

/** Troca o banco inteiro pela leitura mais recente. */
export function replaceDb(next: AppDb) {
  db = next;
  version = Math.max(version, 0) + 1;
  listeners.forEach((l) => l());
}

export function subscribeDb(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Versão do banco (muda a cada leitura; -1 = ainda carregando). */
export function getDbVersion() {
  return version;
}
