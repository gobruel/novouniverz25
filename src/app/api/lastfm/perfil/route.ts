/**
 * Perfil a partir do Last.fm (cadastro › "Seu perfil", decidido em 27/11/2026).
 * GET: sugestão de nome, @ e foto, pelo perfil do Last.fm ligado à conta.
 * POST { usar: boolean }: usa (ou tira) a foto do Last.fm como foto de perfil.
 *   A foto é copiada uma vez (só o endereço); não acompanha mudanças no Last.fm.
 * O endereço da foto sai do Last.fm pelo servidor, nunca do navegador.
 */
import { suggestHandleFromLastfm } from "@/domain/profile-rules";
import { lastfmClient } from "@/server/lastfm/client";
import { getLastfmUserInfo } from "@/server/lastfm/user-info";
import { supabaseAdmin, userIdFromRequest } from "@/server/supabase-admin";

async function context(request: Request) {
  const admin = supabaseAdmin();
  if (!admin || !process.env.LASTFM_API_KEY) return { error: Response.json({ error: "not-configured" }, { status: 503 }) };
  const userId = await userIdFromRequest(admin, request);
  if (!userId) return { error: Response.json({ error: "not-authenticated" }, { status: 401 }) };
  const { data: conn } = await admin.from("lastfm_connections").select("username").eq("user_id", userId).maybeSingle();
  if (!conn) return { error: Response.json({ error: "not-connected" }, { status: 404 }) };
  const info = await getLastfmUserInfo(lastfmClient(), conn.username as string);
  if (!info.ok) {
    console.warn(`[lastfm/perfil] user.getInfo ${info.error.code}`);
    return { error: Response.json({ error: info.error.code === "33" ? "lastfm-pro" : "lastfm" }, { status: 502 }) };
  }
  return { admin, userId, info: info.data };
}

export async function GET(request: Request) {
  const c = await context(request);
  if ("error" in c) return c.error;
  const handle = suggestHandleFromLastfm(c.info.username);
  const { data: taken } = await c.admin.from("profiles").select("id").eq("handle", handle).neq("id", c.userId).maybeSingle();
  return Response.json(
    {
      username: c.info.username,
      displayName: c.info.realName ?? c.info.username,
      handle,
      handleAvailable: !taken,
      imageUrl: c.info.imageUrl,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const c = await context(request);
  if ("error" in c) return c.error;
  const body = (await request.json().catch(() => ({}))) as { usar?: unknown };
  if (body.usar === true && !c.info.imageUrl) return Response.json({ error: "no-photo" }, { status: 404 });
  const avatarUrl = body.usar === true ? c.info.imageUrl : null;
  const { error } = await c.admin.from("profiles").update({ avatar_url: avatarUrl }).eq("id", c.userId);
  if (error) {
    console.error(`[lastfm/perfil] profiles: ${error.message}`);
    return Response.json({ error: "failed" }, { status: 500 });
  }
  return Response.json({ ok: true, avatarUrl });
}
