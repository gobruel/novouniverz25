/**
 * Começa a conexão com o Last.fm: guarda quem pediu (cookie assinado) e
 * devolve o endereço da página de autorização do Last.fm.
 * Corpo: { voltar?: "/caminho" } (para onde a pessoa volta depois).
 */
import { lastfmClient } from "@/server/lastfm/client";
import { authStateCookie, encodeAuthState, safeBackPath } from "@/server/lastfm/auth-state";
import { supabaseAdmin, userIdFromRequest } from "@/server/supabase-admin";

export async function POST(request: Request) {
  const admin = supabaseAdmin();
  const callback = process.env.LASTFM_CALLBACK_URL;
  if (!admin || !callback || !process.env.LASTFM_API_KEY) return Response.json({ error: "not-configured" }, { status: 503 });

  const userId = await userIdFromRequest(admin, request);
  if (!userId) {
    console.warn("[lastfm/conectar] sem sessão válida");
    return Response.json({ error: "not-authenticated" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { voltar?: unknown };
  const state = encodeAuthState(userId, safeBackPath(body.voltar));
  const secure = new URL(callback).protocol === "https:";
  return Response.json(
    { url: lastfmClient().authorizeUrl(callback) },
    { headers: { "Set-Cookie": authStateCookie(state, secure), "Cache-Control": "no-store" } },
  );
}
