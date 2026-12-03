/**
 * Título e capa de um link do Spotify num post do Feed (regras › Social da
 * Fase 3 › Link do Spotify). Chamada uma vez por quem acabou de postar: o
 * servidor lê o link já validado e guardado pelo banco (só open.spotify.com),
 * busca no oEmbed público do Spotify e grava. Se falhar, o post fica só com o
 * botão "Ouvir no Spotify".
 */
import { supabaseAdmin, userIdFromRequest } from "@/server/supabase-admin";

const OEMBED = "https://open.spotify.com/oembed";
const TIMEOUT_MS = 4000;

export async function POST(request: Request) {
  const admin = supabaseAdmin();
  if (!admin) return Response.json({ error: "not-configured" }, { status: 503 });
  const userId = await userIdFromRequest(admin, request);
  if (!userId) return Response.json({ error: "not-authenticated" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { postId?: unknown } | null;
  const postId = typeof body?.postId === "string" ? body.postId : "";
  if (!/^[0-9a-f-]{36}$/i.test(postId)) return Response.json({ error: "invalid" }, { status: 400 });

  // Só o autor, só posts com link do Spotify e só uma vez.
  const { data: post } = await admin
    .from("group_posts")
    .select("author_id, attach_kind, spotify_url, spotify_title")
    .eq("id", postId)
    .maybeSingle();
  if (!post || post.author_id !== userId || post.attach_kind !== "spotify" || !post.spotify_url) {
    return Response.json({ error: "invalid" }, { status: 404 });
  }
  if (post.spotify_title) return Response.json({ ok: true });
  // O banco já garante o formato; conferido de novo antes de sair para a rede.
  if (!/^https:\/\/open\.spotify\.com\/(track|album|artist|playlist)\/[A-Za-z0-9]+$/.test(post.spotify_url)) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  let title: string | null = null;
  let image: string | null = null;
  try {
    const res = await fetch(`${OEMBED}?url=${encodeURIComponent(post.spotify_url)}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (res.ok) {
      const data = (await res.json()) as { title?: unknown; thumbnail_url?: unknown };
      title = typeof data.title === "string" ? data.title : null;
      image = typeof data.thumbnail_url === "string" ? data.thumbnail_url : null;
    }
  } catch {
    // oEmbed fora do ar: fica só o botão "Ouvir no Spotify".
  }
  // Artista: oEmbed não traz; a descrição da página pública começa por ele
  // ("Artista · Álbum · 2025"). Só faixa e álbum; se falhar, fica sem.
  let artist: string | null = null;
  if (title && /\/(track|album)\//.test(post.spotify_url)) {
    try {
      const page = await fetch(post.spotify_url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { "Accept-Language": "pt-BR" } });
      if (page.ok) {
        const html = (await page.text()).slice(0, 200_000);
        const desc = /<meta[^>]+property="og:description"[^>]+content="([^"]*)"/i.exec(html)?.[1] ?? "";
        const first = desc.split(" · ")[0]?.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').trim();
        artist = first && first.length <= 200 && desc.includes(" · ") ? first : null;
      }
    } catch {
      // Página fora do ar: fica sem artista.
    }
  }
  if (!title) return Response.json({ ok: false });
  const { error } = await admin.rpc("set_post_spotify_meta", { p_post: postId, p_title: title, p_image: image, p_artist: artist });
  return Response.json({ ok: !error });
}
