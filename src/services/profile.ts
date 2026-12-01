/**
 * Perfil: editar nome e @usuário, e-mail, Last.fm (desconectar e "Tentar
 * novamente"), excluir conta e sair, pelo Supabase.
 */
import { getDb } from "@/data/store";
import { getUser, listGroupsForUser } from "@/data/repository";
import { validateEmail } from "@/domain/auth-validation";
import { SYNC_RETRY } from "@/domain/constants";
import { groupsBlockingAccountDeletion, validateDisplayName, validateHandle } from "@/domain/profile-rules";
import type { Group, User } from "@/domain/types";
import { refreshRemote } from "@/data/remote-store";
import { dbErrorCode, supabase } from "@/lib/supabase";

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

export function isHandleTaken(handle: string, exceptUserId: string) {
  return getDb().users.some((u) => u.id !== exceptUserId && !u.removed && u.handle.toLowerCase() === handle);
}

/** Chamada às rotas do servidor com o token da sessão. null = sem resposta (rede). */
async function authorizedFetch(url: string, init: RequestInit) {
  const { data } = await supabase().auth.getSession();
  return fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}`, "Content-Type": "application/json" },
  }).catch(() => null);
}

/** Acorda a fila do Last.fm no servidor (o servidor limita a 1 pedido por minuto). */
export function wakeSyncQueue() {
  void authorizedFetch("/api/sync/acordar", { method: "POST" });
}

const PHOTO_ERRORS: Record<string, string> = {
  "no-photo": "Seu perfil do Last.fm não tem foto.",
  "not-connected": "Conecte o Last.fm para usar a foto de lá.",
  "not-authenticated": "Sua sessão terminou. Entre de novo para continuar.",
};

const HANDLE_ERRORS: Record<string, string> = {
  "handle-taken": "Esse @usuário já está em uso.",
  "invalid-handle": "Use só letras sem acento, números, ponto e sublinhado.",
};

export const profileService = {
  /** Cadastro interrompido antes de "Seu perfil"? Na dúvida (erro), não desvia. */
  async profileConfirmed() {
    const { data, error } = await supabase().rpc("profile_confirmed");
    return error ? true : data !== false;
  },
  async lastfmSuggestion(): Promise<LastfmProfileSuggestion | null> {
    const res = await authorizedFetch("/api/lastfm/perfil", { method: "GET" });
    return res?.ok ? ((await res.json()) as LastfmProfileSuggestion) : null;
  },

  /** Usa (ou tira) a foto do Last.fm. Erro vem com o texto para a tela. */
  async useLastfmPhoto(use: boolean): Promise<{ ok: true } | { ok: false; message: string }> {
    const res = await authorizedFetch("/api/lastfm/perfil", { method: "POST", body: JSON.stringify({ usar: use }) });
    if (!res?.ok) {
      const code = res ? ((await res.json().catch(() => ({}))) as { error?: string }).error : undefined;
      return { ok: false, message: PHOTO_ERRORS[code ?? ""] ?? "Não conseguimos buscar a foto no Last.fm. Tente de novo." };
    }
    // A foto já foi gravada: falha ao reler a tela não vira erro (a próxima leitura traz a foto).
    await refreshRemote().catch(() => undefined);
    return { ok: true };
  },

  async updateProfile(userId: string, input: { displayName: string; handle: string }): Promise<UpdateProfileResult> {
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
  async updateEmail(email: string): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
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
  async retrySync(): Promise<RetrySyncResult> {
    const { error } = await supabase().rpc("request_resync");
    const code = dbErrorCode(error);
    if (code) return { ok: false, message: RETRY_ERRORS[code] ?? "Não deu para tentar de novo agora. Tente daqui a pouco." };
    // Acorda a fila no servidor (sem esperar o agendador diário).
    void authorizedFetch("/api/sync/acordar", { method: "POST" });
    await refreshRemote();
    return { ok: true };
  },

  async deleteAccount(userId: string, typed: string): Promise<DeleteAccountResult> {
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


/** Sair. */
export function signOut() {
  void supabase().auth.signOut().then(() => refreshRemote());
}

export interface TrackSearchHit {
  name: string;
  artist: string;
  imageUrl: string | null;
}

/** Música do perfil: busca no Last.fm pelo servidor. null = falhou. */
export async function searchLastfmTracks(query: string): Promise<TrackSearchHit[] | null> {
  const res = await authorizedFetch(`/api/lastfm/buscar-musica?q=${encodeURIComponent(query)}`, { method: "GET" });
  if (!res?.ok) return null;
  return ((await res.json()) as { tracks: TrackSearchHit[] }).tracks;
}
