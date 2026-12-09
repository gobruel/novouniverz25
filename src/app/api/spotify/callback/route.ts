/**
 * Volta da autorização do Spotify (só em desenvolvimento). Mostra o refresh token
 * uma vez, para colar no .env e na Vercel como SPOTIFY_REFRESH_TOKEN. Não grava em lugar nenhum.
 */
import { cookies } from "next/headers";
import { exchangeCode } from "@/server/spotify/client";
import { SPOTIFY_REDIRECT_URI } from "@/server/spotify/redirect";

const page = (body: string, status = 200) =>
  new Response(`<!doctype html><meta charset="utf-8"><title>Spotify</title><body style="font-family:sans-serif;max-width:720px;margin:40px auto">${body}</body>`, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });

export async function GET(request: Request) {
  if (process.env.NODE_ENV === "production") return new Response("Não encontrado", { status: 404 });
  const url = new URL(request.url);
  const jar = await cookies();
  const expected = jar.get("spotify_state")?.value;
  jar.delete({ name: "spotify_state", path: "/api/spotify" });
  if (url.searchParams.get("error")) return page(`<p>Autorização cancelada: ${url.searchParams.get("error")?.replace(/[<>&"]/g, "")}</p>`, 400);
  const code = url.searchParams.get("code");
  if (!code || !expected || url.searchParams.get("state") !== expected) return page("<p>Pedido inválido. Abra /api/spotify/autorizar de novo.</p>", 400);
  try {
    const { refreshToken } = await exchangeCode(code, SPOTIFY_REDIRECT_URI);
    return page(
      `<h1>Spotify autorizado</h1><p>Cole no <code>.env</code> (e na Vercel, teste e produção):</p>` +
        `<pre style="white-space:pre-wrap;word-break:break-all;background:#eee;padding:12px">SPOTIFY_REFRESH_TOKEN=${refreshToken}</pre>` +
        `<p>Depois feche esta aba. O token não fica guardado aqui.</p>`,
    );
  } catch {
    return page("<p>O Spotify recusou o código. Confira o Client ID, o Secret e o Redirect URI e tente de novo.</p>", 502);
  }
}
