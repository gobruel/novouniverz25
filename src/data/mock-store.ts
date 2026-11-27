/**
 * Banco simulado da Parte A. Começa com uma cópia da fixture e guarda as
 * alterações (grupos criados, entradas, "Iniciar grupo", amizades, perfil, sessão) no
 * localStorage, para sobreviverem à navegação. Na Fase 2 dá lugar ao Supabase.
 *
 * Só o repository e os serviços simulados usam este módulo.
 */
import type { Friendship, Group, User } from "@/domain/types";
import { friendships } from "./fixtures/friendships";
import { groups } from "./fixtures/groups";
import { users } from "./fixtures/users";

export interface MockSession {
  /** Usuário simulado logado. */
  userId: string | null;
  /** Grupo principal escolhido por usuário. */
  primaryGroupByUser: Record<string, string>;
}

export interface MockDb {
  groups: Group[];
  users: User[];
  friendships: Friendship[];
  session: MockSession;
}

/** v2: amizades, e-mail e novos usuários (dados v1 salvos são descartados). */
const STORAGE_KEY = "univer25.mock.v2";

/** Sem login, a simulação abre como Gabriel. */
export const DEFAULT_SIMULATED_USER = "u-gabriel";

function seed(): MockDb {
  return structuredClone({ groups, users, friendships, session: { userId: null, primaryGroupByUser: {} } });
}

let db: MockDb = seed();
let version = 0;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) db = JSON.parse(raw) as MockDb;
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
  version++;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Sem localStorage: a alteração vale só até recarregar a página.
  }
  listeners.forEach((l) => l());
}

/** Volta para a fixture original (botão do modo simulado). */
export function resetDb() {
  const session = getDb().session;
  db = { ...seed(), session };
  version++;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {}
  listeners.forEach((l) => l());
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
