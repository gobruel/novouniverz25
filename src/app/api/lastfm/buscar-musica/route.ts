/**
 * Busca de músicas no Last.fm para a música do perfil (decidido em 01/12/2026).
 * GET ?q=texto (2 a 100 caracteres). Só para quem está logado; a chave do Last.fm fica no servidor.
 */
import { lastfmClient } from "@/server/lastfm/client";
import { searchTracks } from "@/server/lastfm/track-search";
import { supabaseAdmin, userIdFromRequest } from "@/server/supabase-admin";

export async function GET(request: Request) {
  const admin = supabaseAdmin();
  if (!admin || !process.env.LASTFM_API_KEY) return Response.json({ error: "not-configured" }, { status: 503 });
  if (!(await userIdFromRequest(admin, request))) return Response.json({ error: "not-authenticated" }, { status: 401 });
  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2 || q.length > 100) return Response.json({ error: "invalid-query" }, { status: 400 });
  const r = await searchTracks(lastfmClient(), q);
  if (!r.ok) {
    console.warn(`[lastfm/buscar-musica] track.search ${r.error.code}`);
    return Response.json({ error: "lastfm" }, { status: 502 });
  }
  return Response.json({ tracks: r.data }, { headers: { "Cache-Control": "no-store" } });
}
