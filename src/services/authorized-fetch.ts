/**
 * Chamada às rotas do servidor (/api/...) com o token da sessão no cabeçalho.
 * O servidor descobre quem é a pessoa pelo token, nunca por um id enviado.
 * null = sem resposta (rede).
 */
import { supabase } from "@/lib/supabase";

export async function authorizedFetch(url: string, init: RequestInit = {}): Promise<Response | null> {
  const { data } = await supabase().auth.getSession();
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${data.session?.access_token ?? ""}`);
  if (init.body !== undefined && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  return fetch(url, { ...init, headers }).catch((e: unknown) => {
    // Cancelado pela própria tela: repassa, para quem chamou distinguir de falha de rede.
    if (init.signal?.aborted) throw e;
    return null;
  });
}
