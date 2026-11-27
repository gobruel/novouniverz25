/**
 * Cliente do Supabase no navegador e o modo de dados do app.
 *
 * - "supabase": contas, perfis, grupos e membros reais (projeto do .env).
 * - "mock": banco simulado da Parte A (fixture + localStorage).
 *
 * Sem as chaves no .env, ou com NEXT_PUBLIC_DATA_MODE=simulado, o app roda
 * no modo simulado. As variáveis NEXT_PUBLIC_ são fixadas no build.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const DATA_MODE: "supabase" | "mock" =
  process.env.NEXT_PUBLIC_DATA_MODE === "simulado" || !url || !anonKey ? "mock" : "supabase";

export const isSupabaseMode = DATA_MODE === "supabase";

let client: SupabaseClient | null = null;

/** Cliente único do navegador. A sessão fica no localStorage. */
export function supabase(): SupabaseClient {
  if (!isSupabaseMode) throw new Error("Supabase não configurado (modo simulado).");
  if (!client) {
    client = createClient(url, anonKey, {
      // O código dos links do e-mail é trocado pela sessão em /auth/retorno, de propósito.
      auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    });
  }
  return client;
}

/** Erros das funções do banco chegam como mensagens curtas ("group-limit"). */
export function dbErrorCode(error: { message?: string } | null | undefined): string | null {
  if (!error) return null;
  const msg = error.message ?? "";
  return /^[a-z-]+$/.test(msg) ? msg : "network";
}
