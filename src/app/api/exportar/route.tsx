/**
 * Exportar como imagem: recebe os dados já montados na tela e devolve o PNG.
 * Gerado no servidor (next/og): as capas do Deezer e do Last.fm entram sem
 * problema de CORS. Só imagens de endereços permitidos (domain/share-image).
 */
import { ImageResponse } from "next/og";
import { renderShareImage } from "@/components/share/share-templates";
import { SHARE_FORMATS, parseShareData, parseShareOptions, siteLabel } from "@/domain/share-image";
import { withInlineImages } from "@/server/share-images";
import { supabaseAdmin, userIdFromRequest } from "@/server/supabase-admin";

type Font = { name: string; data: ArrayBuffer; weight: 400 | 700 | 800; style: "normal" };
let fonts: Promise<Font[]> | null = null;

/** Open Sans (títulos), Geist e Geist Mono do Google Fonts (uma vez por processo); sem rede, fica a fonte padrão. */
async function loadFont(family: string, weight: 400 | 700 | 800): Promise<Font | null> {
  try {
    const css = await fetch(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}`).then((r) => r.text());
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    const data = await fetch(url).then((r) => r.arrayBuffer());
    return { name: family, data, weight, style: "normal" };
  } catch {
    return null;
  }
}

function getFonts() {
  fonts ??= Promise.all([loadFont("Open Sans", 800), loadFont("Geist", 400), loadFont("Geist", 700), loadFont("Geist", 800), loadFont("Geist Mono", 400), loadFont("Geist Mono", 700)]).then(
    (list) => list.filter((f): f is Font => f !== null),
  );
  return fonts;
}

export async function POST(request: Request) {
  // Só para quem está logado: gerar a imagem custa processamento no servidor.
  const admin = supabaseAdmin();
  if (!admin) return Response.json({ error: "not-configured" }, { status: 503 });
  if (!(await userIdFromRequest(admin, request))) return Response.json({ error: "not-authenticated" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { options?: unknown; data?: unknown } | null;
  const options = parseShareOptions(body?.options);
  const data = parseShareData(body?.data);
  if (!options || !data) return Response.json({ error: "invalid" }, { status: 400 });

  const { width, height } = SHARE_FORMATS[options.format];
  try {
    const [inlined, loadedFonts] = await Promise.all([withInlineImages(data), getFonts()]);
    return new ImageResponse(renderShareImage(inlined, options, siteLabel(process.env.APP_URL)), {
      width,
      height,
      fonts: loadedFonts,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    console.warn(`[exportar] ${String(e)}`);
    return Response.json({ error: "render" }, { status: 500 });
  }
}
