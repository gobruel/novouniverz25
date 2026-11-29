import { ArrowDown, ArrowUp, Equal, RotateCcw, Star } from "lucide-react";
import type { Movement } from "@/domain/types";
import { cn } from "@/lib/cn";

const config: Record<Movement, { bg: string; text: string; describe: (d?: number) => string }> = {
  up: { bg: "bg-move-up-soft/15", text: "text-move-up-soft", describe: (d) => `Subiu ${d ?? ""} ${d === 1 ? "posição" : "posições"}` },
  down: { bg: "bg-move-down-soft/15", text: "text-move-down-soft", describe: (d) => `Caiu ${d ?? ""} ${d === 1 ? "posição" : "posições"}` },
  "re-entry": { bg: "bg-move-re-soft/15", text: "text-move-re-soft", describe: () => "Reentrada" },
  new: { bg: "bg-move-new-soft/15", text: "text-move-new-soft", describe: () => "Estreia" },
  same: { bg: "bg-white/10", text: "text-move-same-soft", describe: () => "Manteve a posição" },
};

/**
 * Etiqueta de movimento abaixo da posição (grupo.jpeg). Teste do redesign (29/11/2026):
 * etiqueta suave, com a cor a 16% no fundo e cheia no texto (as versões "-soft" das
 * cores de movimento passam de 7:1 no fundo escuro). Estreia com estrela.
 */
export function MovementBadge({ movement, delta, className }: { movement: Movement; delta?: number; className?: string }) {
  const c = config[movement];
  return (
    <span
      title={c.describe(delta)}
      className={cn(
        "inline-flex h-5 min-w-9 items-center justify-center gap-0.5 rounded-md px-1.5 font-mono text-xs font-bold uppercase",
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
