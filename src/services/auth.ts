/**
 * Autenticação simulada (Parte A). Nenhuma conta real é criada.
 * Na Fase 2 esta interface passa a ser implementada com o Supabase,
 * sem mudar as telas.
 */
import { MOCK_LATENCY_MS, OFFLINE_EMAIL, mockAccounts } from "@/data/fixtures/accounts";

export type SignUpResult = { ok: true; email: string } | { ok: false; error: "email-taken" | "network" };
export type SignInResult = { ok: true; userId: string } | { ok: false; error: "wrong-password" | "not-found" | "network" };
export type RecoveryResult = { ok: true } | { ok: false; error: "network" };
export type LastfmConnectResult = { ok: true; username: string } | { ok: false; error: "network" };

export interface AuthService {
  signUp(input: { email: string; password: string }): Promise<SignUpResult>;
  signIn(input: { email: string; password: string }): Promise<SignInResult>;
  requestPasswordReset(email: string): Promise<RecoveryResult>;
  /** Simula a autorização no próprio Last.fm. */
  connectLastfm(): Promise<LastfmConnectResult>;
}

const wait = () => new Promise((r) => setTimeout(r, MOCK_LATENCY_MS));
const norm = (email: string) => email.trim().toLowerCase();

export const mockAuthService: AuthService = {
  async signUp({ email }) {
    await wait();
    if (norm(email) === OFFLINE_EMAIL) return { ok: false, error: "network" };
    if (mockAccounts.some((a) => a.email === norm(email))) return { ok: false, error: "email-taken" };
    return { ok: true, email: norm(email) };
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
  async connectLastfm() {
    await wait();
    return { ok: true, username: "novo.ouvinte" };
  },
};

export const authService: AuthService = mockAuthService;
