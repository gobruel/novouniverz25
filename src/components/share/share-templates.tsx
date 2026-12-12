/**
 * Imagem de exportar: escolhe o modelo e monta o JSX para o next/og (Satori).
 * Os modelos (Figma, 11/12/2026) ficam em templates-semana.tsx; as peças, em share-parts.tsx.
 */
import { SHARE_ACCENTS, SHARE_FORMATS, type ShareImageData, type ShareImageOptions } from "@/domain/share-image";
import { BG, type Ctx } from "./share-parts";
import { Capas, Faixas, Resumo, Top10, Top5 } from "./templates-semana";

const RENDER = { resumo: Resumo, faixas: Faixas, capas: Capas, top10: Top10, top5: Top5 } as const;

/** O JSX da imagem (largura e altura vêm do formato; `site` é o endereço do rodapé). */
export function renderShareImage(d: ShareImageData, o: ShareImageOptions, site: string) {
  const { width: W, height: H } = SHARE_FORMATS[o.format];
  const { color: accent, on } = SHARE_ACCENTS[o.accent];
  const s = Math.min(W, H) / 1080;
  const ctx: Ctx = { d, o, W, H, accent, on, s, site };
  return (
    <div style={{ display: "flex", width: W, height: H, fontFamily: "Geist", color: "#fff", backgroundColor: BG }}>{RENDER[o.template](ctx)}</div>
  );
}
