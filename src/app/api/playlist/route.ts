/**
 * Playlist no Spotify (08/12/2026): grupo, perfil ou especial. Cria ou renova pela conta do app
 * e devolve o link. Detalhes em src/server/spotify/playlists.ts.
 */
import { supabaseAdmin, userIdFromRequest } from "@/server/supabase-admin";
import { SpotifyError } from "@/server/spotify/client";
import { ensurePlaylist, parsePlaylistRequest, PlaylistRequestError } from "@/server/spotify/playlists";

export const maxDuration = 60;

const STATUS: Record<SpotifyError["code"], number> = {
  "not-configured": 503,
  auth: 503,
  forbidden: 503,
  quota: 503,
  "rate-limit": 429,
  unavailable: 502,
};

export async function POST(request: Request) {
  const admin = supabaseAdmin();
  if (!admin) return Response.json({ error: "not-configured" }, { status: 503 });
  const userId = await userIdFromRequest(admin, request);
  if (!userId) return Response.json({ error: "not-authenticated" }, { status: 401 });

  const req = parsePlaylistRequest(await request.json().catch(() => null));
  if (!req) return Response.json({ error: "invalid" }, { status: 400 });

  try {
    return Response.json(await ensurePlaylist(admin, userId, req));
  } catch (error) {
    if (error instanceof PlaylistRequestError) {
      return Response.json({ error: error.code }, { status: error.code === "forbidden" ? 403 : error.code === "not-found" ? 404 : 400 });
    }
    if (error instanceof SpotifyError) {
      console.error("[playlist]", error.code, error.message);
      return Response.json({ error: error.code }, { status: STATUS[error.code] });
    }
    console.error("[playlist]", error);
    return Response.json({ error: "failed" }, { status: 500 });
  }
}
