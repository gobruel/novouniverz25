/**
 * Sessão: quem está logado e o grupo principal. No modo simulado, guardada
 * no banco simulado; no modo Supabase, a sessão vem do Supabase Auth e o grupo
 * principal fica em user_preferences.
 */
import { getDb, replaceDb, resetDb, updateDb } from "@/data/mock-store";
import { MOCK_LATENCY_MS } from "@/data/fixtures/accounts";
import { refreshRemote } from "@/data/remote-store";
import { isSupabaseMode, supabase } from "@/lib/supabase";
import { authService } from "./auth";

/** Modo simulado: troca quem está logado. No modo Supabase, o login já criou a sessão. */
export function signInAs(userId: string) {
  if (isSupabaseMode) return;
  updateDb((db) => ({ ...db, session: { ...db.session, userId } }));
}

export function setPrimaryGroup(userId: string, groupId: string) {
  const change = (db: ReturnType<typeof getDb>) => ({
    ...db,
    session: { ...db.session, primaryGroupByUser: { ...db.session.primaryGroupByUser, [userId]: groupId } },
  });
  if (!isSupabaseMode) return updateDb(change);
  // Muda na tela na hora e grava no banco; se falhar, a releitura desfaz.
  replaceDb(change(getDb()));
  void supabase()
    .rpc("set_primary_group", { p_group: groupId })
    .then(({ error }) => (error ? refreshRemote() : undefined));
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
export function createSimulatedAccount(
  email: string,
  lastfmUsername?: string,
  profile?: { displayName: string; handle: string },
): string {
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
        displayName: profile?.displayName.trim() || firstName.charAt(0).toUpperCase() + firstName.slice(1, 40),
        handle: profile?.handle || handle,
        avatarColor: "#b9cfff",
        lastfm: lastfmUsername ? { status: "syncing", username: lastfmUsername } : { status: "disconnected" },
      },
    ],
    session: { ...db.session, userId: id },
  }));
  return id;
}
