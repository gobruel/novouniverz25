import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Número + rótulo (ex.: "68 PLAYS", "Semanas 78"). Números em Geist Mono. */
export function Stat({
  value,
  label,
  layout = "value-first",
  size = "md",
  className,
}: {
  value: ReactNode;
  label: string;
  layout?: "value-first" | "label-first";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const valueCls = cn("font-mono font-semibold tabular-nums", size === "lg" ? "text-h4" : size === "md" ? "text-body2" : "text-label1");
  const labelCls =
    layout === "label-first" ? "text-label2 text-fg-subtle" : "text-caption text-fg-subtle";

  return (
    <div className={cn("flex flex-col items-center gap-0.5 text-center", className)}>
      {layout === "label-first" ? (
        <>
          <span className={labelCls}>{label}</span>
          <span className={valueCls}>{value}</span>
        </>
      ) : (
        <>
          <span className={valueCls}>{value}</span>
          <span className={labelCls}>{label}</span>
        </>
      )}
    </div>
  );
}

/** Quadrado colorido com número (Estreias / Subiram / Saíram). */
export function CountTile({ value, label, tone }: { value: number; label: string; tone: "new" | "up" | "out" }) {
  const color = tone === "new" ? "text-move-new" : tone === "up" ? "text-move-up" : "text-move-down";
  return (
    <div className="flex flex-col items-center gap-1">
      <span className={cn("font-mono text-h4 font-semibold tabular-nums", color)}>{value}</span>
      <span className="text-label2 text-fg-subtle">{label}</span>
    </div>
  );
}
