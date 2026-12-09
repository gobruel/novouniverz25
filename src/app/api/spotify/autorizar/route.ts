/**
 * Autorizar a conta do app no Spotify (uma vez só, no computador do Gabriel).
 * Só em desenvolvimento: abre http://127.0.0.1:3000/api/spotify/autorizar.
 */
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { SPOTIFY_SCOPE, spotifyCredentials } from "@/server/spotify/client";
import { SPOTIFY_REDIRECT_URI } from "@/server/spotify/redirect";

export async function GET() {
  if (process.env.NODE_ENV === "production") return new Response("Não encontrado", { status: 404 });
  const creds = spotifyCredentials();
  if (!creds) return new Response("Faltam SPOTIFY_CLIENT_ID e SPOTIFY_CLIENT_SECRET no .env", { status: 503 });
  const state = randomBytes(16).toString("hex");
  (await cookies()).set("spotify_state", state, { httpOnly: true, sameSite: "lax", path: "/api/spotify", maxAge: 600 });
  const params = new URLSearchParams({
    response_type: "code",
    client_id: creds.id,
    scope: SPOTIFY_SCOPE,
    redirect_uri: SPOTIFY_REDIRECT_URI,
    state,
    show_dialog: "true",
  });
  return Response.redirect(`https://accounts.spotify.com/authorize?${params}`, 302);
}
