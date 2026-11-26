/**
 * Sessão simulada (Parte A): quem está logado e o grupo principal.
 * Na Fase 2 vem da sessão do Supabase.
 */
import { resetDb, updateDb } from "@/data/mock-store";
import { MOCK_LATENCY_MS } from "@/data/fixtures/accounts";
import { authService } from "./auth";

export function signInAs(userId: string) {
  updateDb((db) => ({ ...db, session: { ...db.session, userId } }));
}

export function setPrimaryGroup(userId: string, groupId: string) {
  updateDb((db) => ({
    ...db,
    session: { ...db.session, primaryGroupByUser: { ...db.session.primaryGroupByUser, [userId]: groupId } },
  }));
}

/** Autorização simulada no Last.fm; depois dela o histórico entra na fila ("sincronizando"). */
export async function connectLastfm(userId: string) {
  const result = await authService.connectLastfm();
  if (!result.ok) return result;
  updateDb((db) => ({
    ...db,
    users: db.users.map((u) => (u.id === userId ? { ...u, lastfm: { status: "syncing", username: result.username } } : u)),
  }));
  return result;
}

/** Restaura grupos e usuários da fixture, mantendo quem está logado. */
export async function resetSimulation() {
  await new Promise((r) => setTimeout(r, MOCK_LATENCY_MS / 3));
  resetDb();
}
