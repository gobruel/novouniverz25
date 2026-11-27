/**
 * Perfil simulado (Parte A): editar nome e @usuário, Last.fm (desconectar e
 * "Tentar novamente"), excluir conta e sair. Na Fase 2 a mesma interface
 * passa a usar o Supabase, sem mudar as telas.
 */
import { MOCK_LATENCY_MS } from "@/data/fixtures/accounts";
import { getDb, updateDb } from "@/data/mock-store";
import { getUser, listGroupsForUser } from "@/data/repository";
import { validateEmail } from "@/domain/auth-validation";
import { activeMembers, isAdmin } from "@/domain/group-rules";
import { groupsBlockingAccountDeletion, normalizeHandle, validateDisplayName, validateHandle } from "@/domain/profile-rules";
import type { Group, User } from "@/domain/types";

export type UpdateProfileResult =
  | { ok: true; user: User }
  | { ok: false; errors: { displayName?: string; handle?: string } };
export type DeleteAccountResult =
  | { ok: true }
  | { ok: false; error: "admin-must-transfer"; groups: Group[] }
  | { ok: false; error: "confirmation" };

/** Palavra que a pessoa digita para confirmar a exclusão. */
export const DELETE_ACCOUNT_WORD = "EXCLUIR";

const wait = (ms = MOCK_LATENCY_MS) => new Promise((r) => setTimeout(r, ms));

function updateUser(userId: string, change: (u: User) => User) {
  updateDb((db) => ({ ...db, users: db.users.map((u) => (u.id === userId ? change(u) : u)) }));
}

export function isHandleTaken(handle: string, exceptUserId: string) {
  return getDb().users.some((u) => u.id !== exceptUserId && !u.removed && u.handle.toLowerCase() === handle);
}

export const profileService = {
  async updateProfile(userId: string, input: { displayName: string; handle: string }): Promise<UpdateProfileResult> {
    await wait();
    const displayName = validateDisplayName(input.displayName) ?? undefined;
    const handle = validateHandle(input.handle, (h) => isHandleTaken(h, userId)) ?? undefined;
    if (displayName || handle) return { ok: false, errors: { displayName, handle } };
    updateUser(userId, (u) => ({ ...u, displayName: input.displayName.trim(), handle: normalizeHandle(input.handle) }));
    return { ok: true, user: getUser(userId)! };
  },

  /**
   * Troca de e-mail simulada (decidido em 26/11/2026): troca na hora e avisa
   * que o link de confirmação foi enviado. Na Fase 2 só vale depois da confirmação.
   */
  async updateEmail(userId: string, email: string): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
    await wait();
    const normalized = email.trim().toLowerCase();
    const invalid = validateEmail(normalized);
    if (invalid) return { ok: false, error: invalid };
    if (getDb().users.some((u) => u.id !== userId && u.email?.toLowerCase() === normalized)) {
      return { ok: false, error: "Esse e-mail já está em uso." };
    }
    updateUser(userId, (u) => ({ ...u, email: normalized }));
    return { ok: true, email: normalized };
  },

  /** A sincronização para; os rankings já guardados continuam (regras › Privacidade e exclusão). */
  async disconnectLastfm(userId: string) {
    await wait();
    updateUser(userId, (u) => ({ ...u, lastfm: { status: "disconnected" } }));
  },

  /** "Tentar novamente" depois de uma falha: a sincronização volta para a fila. */
  async retrySync(userId: string) {
    await wait(MOCK_LATENCY_MS / 2);
    updateUser(userId, (u) =>
      u.lastfm.status === "disconnected"
        ? u
        : { ...u, lastfm: { status: "syncing", username: u.lastfm.username, lastSyncAt: "lastSyncAt" in u.lastfm ? u.lastfm.lastSyncAt : undefined } },
    );
  },

  /**
   * Apaga a conta: a pessoa sai dos grupos (as semanas fechadas ficam como estão e
   * mostram "Usuário removido") e a sessão termina. Grupos em que ela é a única
   * participante são apagados junto.
   */
  async deleteAccount(userId: string, typed: string): Promise<DeleteAccountResult> {
    await wait();
    if (typed.trim().toUpperCase() !== DELETE_ACCOUNT_WORD) return { ok: false, error: "confirmation" };
    const mine = listGroupsForUser(userId);
    const blocking = groupsBlockingAccountDeletion(mine, userId);
    if (blocking.length > 0) return { ok: false, error: "admin-must-transfer", groups: blocking };

    const now = new Date().toISOString();
    const soloIds = new Set(mine.filter((g) => isAdmin(g, userId) && activeMembers(g).length === 1).map((g) => g.id));
    updateDb((db) => ({
      ...db,
      groups: db.groups
        .filter((g) => !soloIds.has(g.id))
        .map((g) => ({ ...g, memberships: g.memberships.map((m) => (m.userId === userId && !m.leftAt ? { ...m, leftAt: now } : m)) })),
      users: db.users.map((u) =>
        u.id === userId ? { ...u, displayName: "Usuário removido", handle: "", lastfm: { status: "disconnected" }, removed: true } : u,
      ),
      session: { ...db.session, userId: null },
    }));
    return { ok: true };
  },
};

/** Sair: a sessão simulada termina (sem login, a simulação volta a abrir como Gabriel). */
export function signOut() {
  updateDb((db) => ({ ...db, session: { ...db.session, userId: null } }));
}
