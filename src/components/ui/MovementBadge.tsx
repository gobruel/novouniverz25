import { ArrowDown, ArrowUp, Equal, RotateCcw, Star } from "lucide-react";
import type { Movement } from "@/domain/types";
import { cn } from "@/lib/cn";

const config: Record<Movement, { bg: string; text: string; describe: (d?: number) => string }> = {
  up: { bg: "bg-move-up/15", text: "text-move-up", describe: (d) => `Subiu ${d ?? ""} ${d === 1 ? "posição" : "posições"}` },
  down: { bg: "bg-move-down/15", text: "text-move-down", describe: (d) => `Caiu ${d ?? ""} ${d === 1 ? "posição" : "posições"}` },
  "re-entry": { bg: "bg-move-re/15", text: "text-move-re", describe: () => "Reentrada" },
  new: { bg: "bg-move-new/15", text: "text-move-new", describe: () => "Estreia" },
  same: { bg: "bg-white/10", text: "text-move-same", describe: () => "Manteve a posição" },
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
        "inline-flex h-5 min-w-9 items-center justify-center gap-0.5 rounded-md px-1.5 font-mono text-xs font-semibold uppercase",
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
