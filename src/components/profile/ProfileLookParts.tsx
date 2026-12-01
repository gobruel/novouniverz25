import type { CSSProperties } from "react";
import { accentOf, coverOf } from "@/data/profile-look";
import type { ProfileLook } from "@/domain/types";

/*
 * Partes da personalização no topo do perfil:
 * capa em degradê, anel da foto na cor de destaque e a música do perfil.
 */

/** Faixa da capa; sem capa escolhida, não aparece (o topo fica como antes). */
export function ProfileCoverBand({ look }: { look?: ProfileLook }) {
  const cover = coverOf(look?.cover);
  if (!cover) return null;
  return (
    // Esmaece de cima para baixo até sumir no fundo roxo (sem borda embaixo).
    <div
      aria-hidden
      className="pointer-events-none absolute top-0 right-[calc(50%-50vw)] left-[calc(50%-50vw)] h-40 sm:h-56"
      style={{
        background: cover.css,
        maskImage: "linear-gradient(to bottom, #000 0%, rgba(0,0,0,0.85) 35%, transparent 100%)",
        WebkitMaskImage: "linear-gradient(to bottom, #000 0%, rgba(0,0,0,0.85) 35%, transparent 100%)",
      }}
    />
  );
}

/** Estilo do anel da foto (cor de destaque), para o Avatar do topo. */
export function accentRing(look?: ProfileLook): CSSProperties | undefined {
  if (!look?.accent) return undefined;
  const a = accentOf(look.accent);
  return { boxShadow: `0 0 0 5px var(--color-bg), 0 0 0 9px ${a.hex}` };
}

