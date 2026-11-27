/**
 * Autenticação. Simulada (Parte A, nenhuma conta real) ou com o Supabase Auth
 * (cadastro, login, recuperação de senha e confirmação de e-mail reais), com a
 * mesma interface: as telas não mudam.
 */
import { MOCK_LATENCY_MS, OFFLINE_EMAIL, mockAccounts } from "@/data/fixtures/accounts";
import { refreshRemote } from "@/data/remote-store";
import { isSupabaseMode, supabase } from "@/lib/supabase";

export type SignUpResult =
  | { ok: true; email: string; /** O Supabase pede a confirmação por e-mail antes de entrar. */ needsConfirmation: boolean }
  | { ok: false; error: "email-taken" | "network" };
export type SignInResult =
  | { ok: true; userId: string }
  | { ok: false; error: "wrong-password" | "not-found" | "email-not-confirmed" | "network" };
export type RecoveryResult = { ok: true } | { ok: false; error: "network" };
export type LastfmConnectResult = { ok: true; username: string } | { ok: false; error: "network" };
export type NewPasswordResult = { ok: true } | { ok: false; error: "expired" | "same-password" | "weak" | "network" };

export interface AuthService {
  signUp(input: { email: string; password: string }): Promise<SignUpResult>;
  signIn(input: { email: string; password: string }): Promise<SignInResult>;
  requestPasswordReset(email: string): Promise<RecoveryResult>;
  /** Nova senha, depois do link do e-mail de recuperação. */
  setNewPassword(password: string): Promise<NewPasswordResult>;
  /**
   * Autorização no próprio Last.fm. Simulada: responde na hora. Real: leva a
   * pessoa para o Last.fm (a promessa não termina) e ela volta para a mesma
   * tela com "?lastfm=" (conectado, em-uso, negado, expirado ou erro), ou
   * para `back`, se vier (o cadastro volta direto para o Dashboard).
   */
  connectLastfm(back?: string): Promise<LastfmConnectResult>;
}

const wait = () => new Promise((r) => setTimeout(r, MOCK_LATENCY_MS));
const norm = (email: string) => email.trim().toLowerCase();

export const mockAuthService: AuthService = {
  async signUp({ email }) {
    await wait();
    if (norm(email) === OFFLINE_EMAIL) return { ok: false, error: "network" };
    if (mockAccounts.some((a) => a.email === norm(email))) return { ok: false, error: "email-taken" };
    return { ok: true, email: norm(email), needsConfirmation: true };
  },
  async signIn({ email, password }) {
    await wait();
    if (norm(email) === OFFLINE_EMAIL) return { ok: false, error: "network" };
    const account = mockAccounts.find((a) => a.email === norm(email));
    if (!account) return { ok: false, error: "not-found" };
    if (account.password !== password) return { ok: false, error: "wrong-password" };
    return { ok: true, userId: account.userId };
  },
  async requestPasswordReset(email) {
    await wait();
    if (norm(email) === OFFLINE_EMAIL) return { ok: false, error: "network" };
    // Sempre "enviado", exista a conta ou não, para não revelar quem tem cadastro.
    return { ok: true };
  },
  async setNewPassword() {
    await wait();
    return { ok: true };
  },
  async connectLastfm() {
    await wait();
    return { ok: true, username: "novo.ouvinte" };
  },
};

/** Para onde os links dos e-mails (confirmação e recuperação) voltam. */
function returnUrl(next: string) {
  return `${window.location.origin}/auth/retorno?para=${encodeURIComponent(next)}`;
}

/** Falha de rede (sem resposta do servidor), diferente de um "não" do servidor. */
function isNetworkError(error: { name?: string; status?: number } | null) {
  return Boolean(error && (error.name === "AuthRetryableFetchError" || error.status === 0 || error.status === undefined));
}

export const supabaseAuthService: AuthService = {
  async signUp({ email, password }) {
    const { data, error } = await supabase().auth.signUp({
      email: norm(email),
      password,
      // A caixa "Tenho 13 anos ou mais" já foi marcada; o banco recusa a conta sem isso.
      options: { data: { age_confirmed: true }, emailRedirectTo: returnUrl("/cadastro?etapa=lastfm") },
    });
    if (error) {
      if (error.code === "user_already_exists" || /already registered/i.test(error.message)) return { ok: false, error: "email-taken" };
      return { ok: false, error: "network" };
    }
    // Com a confirmação ligada, o Supabase responde igual para e-mail já cadastrado, mas sem identidades.
    if (data.user && data.user.identities?.length === 0) return { ok: false, error: "email-taken" };
    if (data.session) await refreshRemote();
    return { ok: true, email: norm(email), needsConfirmation: !data.session };
  },

  async signIn({ email, password }) {
    const { data, error } = await supabase().auth.signInWithPassword({ email: norm(email), password });
    if (error) {
      if (error.code === "email_not_confirmed") return { ok: false, error: "email-not-confirmed" };
      if (isNetworkError(error)) return { ok: false, error: "network" };
      // O Supabase não diz se a conta existe (bom: não revela quem tem cadastro).
      return { ok: false, error: "wrong-password" };
    }
    await refreshRemote();
    return { ok: true, userId: data.user.id };
  },

  async requestPasswordReset(email) {
    const { error } = await supabase().auth.resetPasswordForEmail(norm(email), { redirectTo: returnUrl("/redefinir-senha") });
    // Sempre "enviado" (inclusive se a conta não existe); só a falha de rede aparece.
    return isNetworkError(error) ? { ok: false, error: "network" } : { ok: true };
  },

  async setNewPassword(password) {
    const { error } = await supabase().auth.updateUser({ password });
    if (!error) return { ok: true };
    if (error.code === "same_password") return { ok: false, error: "same-password" };
    if (error.code === "weak_password") return { ok: false, error: "weak" };
    if (error.code === "session_not_found" || error.status === 401 || /session/i.test(error.message)) return { ok: false, error: "expired" };
    return { ok: false, error: "network" };
  },

  async connectLastfm(backPath) {
    const { data } = await supabase().auth.getSession();
    const back = new URL(window.location.href);
    back.searchParams.delete("lastfm");
    const res = await fetch("/api/lastfm/conectar", {
      method: "POST",
      headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}`, "Content-Type": "application/json" },
      body: JSON.stringify({ voltar: backPath ?? back.pathname + back.search }),
    }).catch(() => null);
    const body = res?.ok ? ((await res.json().catch(() => null)) as { url?: string } | null) : null;
    if (!body?.url) return { ok: false, error: "network" };
    window.location.assign(body.url);
    // A página vai para o Last.fm: o botão fica carregando até sair.
    return new Promise<LastfmConnectResult>(() => {});
  },
};

/** ID da conta logada no Supabase (null sem sessão). */
export async function currentAuthUserId(): Promise<string | null> {
  const { data } = await supabase().auth.getSession();
  return data.session?.user.id ?? null;
}

export const authService: AuthService = isSupabaseMode ? supabaseAuthService : mockAuthService;

