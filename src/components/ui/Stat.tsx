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
  const valueCls = cn("font-mono font-bold tabular-nums", size === "lg" ? "text-h4" : size === "md" ? "text-body2" : "text-label1");
  const labelCls =
    layout === "label-first" ? "font-mono text-body3 text-fg-muted" : "text-xs font-bold tracking-wide uppercase text-fg-muted";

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
  const bg = tone === "new" ? "bg-move-new text-neutral-950" : tone === "up" ? "bg-secondary-500 text-neutral-950" : "bg-[#3f1a22] text-neutral-50";
  return (
    <div className="flex flex-col items-center gap-1.5">
      <span className={cn("inline-flex size-7 items-center justify-center rounded-sm font-mono text-label1 font-bold", bg)}>{value}</span>
      <span className="font-mono text-label2 text-fg-muted">{label}</span>
    </div>
  );
}
