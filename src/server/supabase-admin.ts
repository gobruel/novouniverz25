import "server-only";
/**
 * Supabase com a chave de serviço (só no servidor). Quem é a pessoa sai
 * sempre do token da sessão dela, nunca de um id enviado pelo navegador.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function supabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** ID da pessoa pelo cabeçalho "Authorization: Bearer <token da sessão>". */
export async function userIdFromRequest(admin: SupabaseClient, request: Request): Promise<string | null> {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  return error || !data.user ? null : data.user.id;
}
