/**
 * Sessão simulada (Parte A): quem está logado e o grupo principal.
 * Na Fase 2 vem da sessão do Supabase.
 */
import { getDb, resetDb, updateDb } from "@/data/mock-store";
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

/**
 * Fim do cadastro simulado: cria o usuário no banco simulado e entra com ele,
 * para o cadastro terminar no Dashboard (vazio, sem grupos).
 */
export function createSimulatedAccount(email: string, lastfmUsername?: string): string {
  const local = email.trim().toLowerCase().split("@")[0] ?? "ouvinte";
  const base = (local.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9._]/g, "") || "ouvinte").slice(0, 16).padEnd(3, "0");
  const taken = new Set(getDb().users.map((u) => u.handle.toLowerCase()));
  let handle = base;
  for (let n = 2; taken.has(handle); n++) handle = `${base.slice(0, 16)}${n}`;
  // Nome provisório: o começo do e-mail ("nova.ouvinte@…" → "Nova"); dá para trocar em Editar perfil.
  const firstName = local.split(/[._+-]/)[0] || "Ouvinte";
  const id = `u-${Date.now().toString(36)}`;
  const now = new Date().toISOString();
  updateDb((db) => ({
    ...db,
    users: [
      ...db.users,
      {
        id,
        email: email.trim().toLowerCase(),
        memberSince: now,
        displayName: firstName.charAt(0).toUpperCase() + firstName.slice(1, 40),
        handle,
        avatarColor: "#b9cfff",
        lastfm: lastfmUsername ? { status: "syncing", username: lastfmUsername } : { status: "disconnected" },
      },
    ],
    session: { ...db.session, userId: id },
  }));
  return id;
}
