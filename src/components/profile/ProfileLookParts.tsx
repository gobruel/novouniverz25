import type { CSSProperties } from "react";
import { Music2 } from "lucide-react";
import { CoverImage } from "@/components/ui/CoverImage";
import { accentOf, coverOf } from "@/data/profile-look";
import type { ProfileLook } from "@/domain/types";
import { cn } from "@/lib/cn";

/*
 * Partes da personalização no topo do perfil (teste do redesign, 29/11/2026):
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
      className="mt-6 h-32 rounded-t-card sm:h-48"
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

/** Música do perfil, no topo, acima das abas. */
export function ProfileTrack({ look, className }: { look?: ProfileLook; className?: string }) {
  const track = look?.track;
  if (!track) return null;
  const accent = accentOf(look?.accent);
  return (
    <div
      className={cn("flex w-full max-w-xl items-center gap-3.5 rounded-2xl bg-surface p-3 pr-5", className)}
      style={{ borderLeft: `4px solid ${accent.hex}` }}
    >
      <CoverImage src={track.imageUrl} alt={track.name} category="track" className="w-13 shrink-0 rounded-lg" />
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 font-mono text-xs tracking-widest text-fg-muted uppercase">
          <Music2 aria-hidden size={12} /> Música do perfil
        </p>
        <p className="truncate text-body2">
          {track.name}
          {track.artist ? <span className="font-normal text-fg-muted"> · {track.artist}</span> : null}
        </p>
      </div>
    </div>
  );
}
