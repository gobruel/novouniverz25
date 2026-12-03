/**
 * Retorno da autorização no Last.fm (LASTFM_CALLBACK_URL): o Last.fm manda
 * "?token=". Confere o cookie do pedido, troca o token pela sessão, liga o
 * perfil à conta (connect_lastfm, que põe o histórico na fila) e volta para
 * a tela de origem com "?lastfm=" conectado, em-uso, negado, expirado ou erro.
 */
import { after } from "next/server";
import { lastfmClient } from "@/server/lastfm/client";
import { AUTH_STATE_COOKIE, clearAuthStateCookie, decodeAuthState, readCookie } from "@/server/lastfm/auth-state";
import { getLastfmSession } from "@/server/lastfm/session";
import { supabaseAdmin } from "@/server/supabase-admin";
import { wakeSync } from "@/server/sync/trigger";

function back(request: Request, path: string, result: string, reason?: string) {
  // Falhas no log do servidor (só o motivo, sem token nem dados da pessoa).
  if (result !== "conectado") console.warn(`[lastfm/callback] ${result}${reason ? ` (${reason})` : ""}`);
  const url = new URL(path, process.env.APP_URL || request.url);
  url.searchParams.set("lastfm", result);
  const secure = url.protocol === "https:";
  return new Response(null, {
    status: 303,
    headers: { Location: url.toString(), "Set-Cookie": clearAuthStateCookie(secure), "Cache-Control": "no-store" },
  });
}

export async function GET(request: Request) {
  const state = decodeAuthState(readCookie(request, AUTH_STATE_COOKIE));
  // Sem pedido válido (expirou, outro navegador, ou um link forjado): não liga nada.
  if (!state) return back(request, "/dashboard", "expirado", readCookie(request, AUTH_STATE_COOKIE) ? "cookie inválido ou vencido" : "sem cookie");

  const token = new URL(request.url).searchParams.get("token");
  if (!token) return back(request, state.back, "negado");

  const admin = supabaseAdmin();
  if (!admin) return back(request, state.back, "erro", "sem chave do Supabase");

  const session = await getLastfmSession(lastfmClient(), token);
  if (!session.ok) {
    const code = session.error.code;
    const result = code === "14" || code === "15" ? "negado" : code === "33" ? "pro" : "erro";
    return back(request, state.back, result, `auth.getSession ${session.error.code}`);
  }

  const { error } = await admin.rpc("connect_lastfm", {
    p_user: state.userId,
    p_username: session.data.username,
    p_session_key: session.data.sessionKey,
  });
  if (error) return back(request, state.back, /lastfm-taken/.test(error.message) ? "em-uso" : "erro", `connect_lastfm: ${error.message}`);
  // O histórico entrou na fila: acorda a rotina agora, sem esperar o agendador.
  after(wakeSync);
  return back(request, state.back, "conectado");
}
