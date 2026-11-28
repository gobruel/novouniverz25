/**
 * Perfil: editar nome e @usuário, e-mail, Last.fm (desconectar e "Tentar
 * novamente"), excluir conta e sair. Simulado (Parte A) ou com o Supabase,
 * com a mesma interface: as telas não mudam.
 */
import { MOCK_LATENCY_MS } from "@/data/fixtures/accounts";
import { getDb, updateDb } from "@/data/mock-store";
import { getUser, listGroupsForUser } from "@/data/repository";
import { validateEmail } from "@/domain/auth-validation";
import { SYNC_RETRY } from "@/domain/constants";
import { activeMembers, isAdmin } from "@/domain/group-rules";
import { groupsBlockingAccountDeletion, normalizeHandle, suggestHandleFromLastfm, validateDisplayName, validateHandle } from "@/domain/profile-rules";
import type { Group, User } from "@/domain/types";
import { refreshRemote } from "@/data/remote-store";
import { dbErrorCode, isSupabaseMode, supabase } from "@/lib/supabase";

export type UpdateProfileResult =
  | { ok: true; user: User }
  | { ok: false; errors: { displayName?: string; handle?: string } };
export type DeleteAccountResult =
  | { ok: true }
  | { ok: false; error: "admin-must-transfer"; groups: Group[] }
  | { ok: false; error: "confirmation" };

/** Sugestão de perfil a partir do Last.fm (cadastro › "Seu perfil"). */
export interface LastfmProfileSuggestion {
  username: string;
  displayName: string;
  handle: string;
  handleAvailable: boolean;
  imageUrl: string | null;
}

export type RetrySyncResult = { ok: true } | { ok: false; message: string };

const RETRY_ERRORS: Record<string, string> = {
  "too-soon": `Espere ${SYNC_RETRY.manualMinMinutes} minutos desde a última tentativa.`,
  "not-failed": "A sincronização não está com falha.",
  "not-connected": "Conecte o Last.fm primeiro.",
};

/** Palavra que a pessoa digita para confirmar a exclusão. */
export const DELETE_ACCOUNT_WORD = "EXCLUIR";

const wait = (ms = MOCK_LATENCY_MS) => new Promise((r) => setTimeout(r, ms));

function updateUser(userId: string, change: (u: User) => User) {
  updateDb((db) => ({ ...db, users: db.users.map((u) => (u.id === userId ? change(u) : u)) }));
}

export function isHandleTaken(handle: string, exceptUserId: string) {
  return getDb().users.some((u) => u.id !== exceptUserId && !u.removed && u.handle.toLowerCase() === handle);
}

const mockProfileService = {
  /** Simulado: a conta só nasce no fim do cadastro, já com o perfil confirmado. */
  async profileConfirmed(): Promise<boolean> {
    return true;
  },
  /** Simulado: o nome e o @ vêm do usuário do Last.fm; sem foto. */
  async lastfmSuggestion(userId: string): Promise<LastfmProfileSuggestion | null> {
    await wait(MOCK_LATENCY_MS / 3);
    const lastfm = getUser(userId)?.lastfm;
    if (!lastfm || lastfm.status === "disconnected") return null;
    const handle = suggestHandleFromLastfm(lastfm.username);
    return { username: lastfm.username, displayName: lastfm.username, handle, handleAvailable: !isHandleTaken(handle, userId), imageUrl: null };
  },

  /** Simulado: não há foto do Last.fm para usar. */
  async useLastfmPhoto(userId: string, use: boolean): Promise<boolean> {
    void userId;
    void use;
    return true;
  },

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
  /** "Tentar novamente" (falha temporária, depois do intervalo mínimo). */
  async retrySync(userId: string): Promise<RetrySyncResult> {
    await wait(MOCK_LATENCY_MS / 2);
    updateUser(userId, (u) =>
      u.lastfm.status === "disconnected"
        ? u
        : { ...u, lastfm: { status: "syncing", username: u.lastfm.username, lastSyncAt: "lastSyncAt" in u.lastfm ? u.lastfm.lastSyncAt : undefined } },
    );
    return { ok: true };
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

/** Chamada às rotas do servidor com o token da sessão. null = sem resposta (rede). */
async function authorizedFetch(url: string, init: RequestInit) {
  const { data } = await supabase().auth.getSession();
  return fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}`, "Content-Type": "application/json" },
  }).catch(() => null);
}

const HANDLE_ERRORS: Record<string, string> = {
  "handle-taken": "Esse @usuário já está em uso.",
  "invalid-handle": "Use só letras sem acento, números, ponto e sublinhado.",
};

const supabaseProfileService: typeof mockProfileService = {
  /** Cadastro interrompido antes de "Seu perfil"? Na dúvida (erro), não desvia. */
  async profileConfirmed() {
    const { data, error } = await supabase().rpc("profile_confirmed");
    return error ? true : data !== false;
  },
  async lastfmSuggestion() {
    const res = await authorizedFetch("/api/lastfm/perfil", { method: "GET" });
    return res?.ok ? ((await res.json()) as LastfmProfileSuggestion) : null;
  },

  async useLastfmPhoto(_userId, use) {
    const res = await authorizedFetch("/api/lastfm/perfil", { method: "POST", body: JSON.stringify({ usar: use }) });
    if (res?.ok) await refreshRemote();
    return Boolean(res?.ok);
  },

  async updateProfile(userId, input) {
    // As mesmas regras na tela; o banco confere de novo (inclusive o @ de quem a pessoa não vê).
    const displayName = validateDisplayName(input.displayName) ?? undefined;
    const handle = validateHandle(input.handle, (h) => isHandleTaken(h, userId)) ?? undefined;
    if (displayName || handle) return { ok: false, errors: { displayName, handle } };
    const { error } = await supabase().rpc("update_profile", { p_display_name: input.displayName, p_handle: input.handle });
    const code = dbErrorCode(error);
    if (code === "invalid-display-name") return { ok: false, errors: { displayName: validateDisplayName("") ?? "Nome inválido." } };
    if (code && HANDLE_ERRORS[code]) return { ok: false, errors: { handle: HANDLE_ERRORS[code] } };
    if (code) throw new Error(`update_profile: ${code}`);
    await refreshRemote();
    return { ok: true, user: getUser(userId)! };
  },

  /** O e-mail só muda depois do clique no link de confirmação (se a confirmação estiver ligada no projeto). */
  async updateEmail(_userId, email) {
    const normalized = email.trim().toLowerCase();
    const invalid = validateEmail(normalized);
    if (invalid) return { ok: false, error: invalid };
    const { error } = await supabase().auth.updateUser(
      { email: normalized },
      { emailRedirectTo: `${window.location.origin}/auth/retorno?para=${encodeURIComponent("/perfil?aba=configuracao")}` },
    );
    if (error) {
      if (error.code === "email_exists" || /already/i.test(error.message)) return { ok: false, error: "Esse e-mail já está em uso." };
      return { ok: false, error: "Não conseguimos trocar o e-mail agora. Tente de novo." };
    }
    await refreshRemote();
    return { ok: true, email: normalized };
  },

  async disconnectLastfm() {
    const { error } = await supabase().rpc("disconnect_lastfm");
    if (error) throw new Error(`disconnect_lastfm: ${dbErrorCode(error) ?? error.message}`);
    await refreshRemote();
  },
  async retrySync() {
    const { error } = await supabase().rpc("request_resync");
    const code = dbErrorCode(error);
    if (code) return { ok: false, message: RETRY_ERRORS[code] ?? "Não deu para tentar de novo agora. Tente daqui a pouco." };
    // Acorda a fila no servidor (sem esperar o agendador diário).
    void authorizedFetch("/api/sync/acordar", { method: "POST" });
    await refreshRemote();
    return { ok: true };
  },

  async deleteAccount(userId, typed) {
    if (typed.trim().toUpperCase() !== DELETE_ACCOUNT_WORD) return { ok: false, error: "confirmation" };
    const blocking = groupsBlockingAccountDeletion(listGroupsForUser(userId), userId);
    if (blocking.length > 0) return { ok: false, error: "admin-must-transfer", groups: blocking };
    const sb = supabase();
    const { error } = await sb.rpc("delete_account", { p_confirm: typed });
    const code = dbErrorCode(error);
    if (code === "admin-must-transfer") return { ok: false, error: "admin-must-transfer", groups: blocking };
    if (code) throw new Error(`delete_account: ${code}`);
    // O login (auth.users) só o servidor apaga.
    const { data } = await sb.auth.getSession();
    await fetch("/api/conta/excluir", { method: "POST", headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` } });
    await sb.auth.signOut({ scope: "local" });
    await refreshRemote();
    return { ok: true };
  },
};

export const profileService = isSupabaseMode ? supabaseProfileService : mockProfileService;

/** Sair. No modo simulado, sem login, a simulação volta a abrir como Gabriel. */
export function signOut() {
  if (isSupabaseMode) {
    void supabase().auth.signOut().then(() => refreshRemote());
    return;
  }
  updateDb((db) => ({ ...db, session: { ...db.session, userId: null } }));
}
