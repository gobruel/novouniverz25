import "server-only";
/**
 * Pedido de autorização no Last.fm: quem pediu e para onde voltar.
 * Vai num cookie assinado (HMAC), só para as rotas /api/lastfm, válido por
 * 10 minutos. O retorno do Last.fm só aceita o token se o cookie bater.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const AUTH_STATE_COOKIE = "univer25_lastfm";
const MAX_AGE_SECONDS = 600;

export interface AuthState {
  userId: string;
  /** Caminho interno para voltar (sempre começa com uma barra só). */
  back: string;
  exp: number;
}

function secret(): string {
  const s = process.env.LASTFM_SHARED_SECRET;
  if (!s) throw new Error("LASTFM_SHARED_SECRET precisa estar no ambiente.");
  return `univer25-auth-state:${s}`;
}

const mac = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

/** Só caminhos internos: evita mandar a pessoa para outro site depois da autorização. */
export function safeBackPath(path: unknown, fallback = "/dashboard"): string {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return fallback;
  return path;
}

export function encodeAuthState(userId: string, back: string, now = Date.now()): string {
  const payload = Buffer.from(
    JSON.stringify({ userId, back: safeBackPath(back), exp: Math.floor(now / 1000) + MAX_AGE_SECONDS }),
  ).toString("base64url");
  return `${payload}.${mac(payload)}`;
}

export function decodeAuthState(value: string | undefined, now = Date.now()): AuthState | null {
  if (!value) return null;
  const [payload, sig] = value.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(mac(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const state = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as AuthState;
    if (typeof state.userId !== "string" || typeof state.exp !== "number" || state.exp < Math.floor(now / 1000)) return null;
    return { ...state, back: safeBackPath(state.back) };
  } catch {
    return null;
  }
}

export function authStateCookie(value: string, secure: boolean): string {
  return `${AUTH_STATE_COOKIE}=${value}; Path=/api/lastfm; Max-Age=${MAX_AGE_SECONDS}; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}

export function clearAuthStateCookie(secure: boolean): string {
  return `${AUTH_STATE_COOKIE}=; Path=/api/lastfm; Max-Age=0; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}

export function readCookie(request: Request, name: string): string | undefined {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return undefined;
}
