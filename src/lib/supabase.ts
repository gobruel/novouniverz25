/**
 * Cliente do Supabase no navegador (URL e chave pública do .env; as variáveis
 * NEXT_PUBLIC_ são fixadas no build).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

let client: SupabaseClient | null = null;

/** Cliente único do navegador. A sessão fica no localStorage. */
export function supabase(): SupabaseClient {
  if (!url || !anonKey) throw new Error("Supabase não configurado: faltam NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY.");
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
