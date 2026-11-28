import { ArrowDown, ArrowUp, Equal, RotateCcw, Star } from "lucide-react";
import type { Movement } from "@/domain/types";
import { cn } from "@/lib/cn";

const config: Record<Movement, { bg: string; text: string; describe: (d?: number) => string }> = {
  up: { bg: "bg-move-up", text: "text-neutral-950", describe: (d) => `Subiu ${d ?? ""} ${d === 1 ? "posição" : "posições"}` },
  down: { bg: "bg-move-down", text: "text-neutral-950", describe: (d) => `Caiu ${d ?? ""} ${d === 1 ? "posição" : "posições"}` },
  "re-entry": { bg: "bg-move-re", text: "text-neutral-950", describe: () => "Reentrada" },
  new: { bg: "bg-move-new", text: "text-neutral-950", describe: () => "Estreia" },
  same: { bg: "bg-move-same", text: "text-white", describe: () => "Manteve a posição" },
};

/**
 * Etiqueta de movimento abaixo da posição (grupo.jpeg). Texto escuro em todas
 * as cores para passar de 4,5:1 (o branco do Figma dava 3,9:1 no vermelho e no
 * laranja; ajustado em 28/11/2026). Estreia com estrela.
 */
export function MovementBadge({ movement, delta, className }: { movement: Movement; delta?: number; className?: string }) {
  const c = config[movement];
  return (
    <span
      title={c.describe(delta)}
      className={cn(
        "inline-flex h-4 min-w-8 items-center justify-center gap-0.5 rounded-[3px] px-1.5 font-mono text-[10px] font-bold uppercase",
        c.bg,
        c.text,
        className,
      )}
    >
      <span className="sr-only">{c.describe(delta)}</span>
      <span aria-hidden className="inline-flex items-center gap-0.5">
        {movement === "up" && (
          <>
            <ArrowUp size={10} strokeWidth={3} />
            {delta}
          </>
        )}
        {movement === "down" && (
          <>
            <ArrowDown size={10} strokeWidth={3} />
            {delta}
          </>
        )}
        {movement === "re-entry" && (
          <>
            <RotateCcw size={9} strokeWidth={3} />
            RE
          </>
        )}
        {movement === "new" && (
          <>
            <Star size={9} strokeWidth={0} fill="currentColor" />
            NEW
          </>
        )}
        {movement === "same" && <Equal size={10} strokeWidth={3} />}
      </span>
    </span>
  );
}
