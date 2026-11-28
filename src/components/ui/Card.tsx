import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type CardTone = "default" | "raised" | "glow";

const tones: Record<CardTone, string> = {
  // Redesign: um card só (surface + borda sutil). "raised" fica um degrau acima.
  default: "border border-border bg-surface",
  raised: "border border-border bg-surface-strong",
  // Moldura roxa com brilho (prévias da Landing, home.jpeg)
  glow: "border-2 border-primary-700 bg-bg shadow-[0_0_40px_-8px] shadow-primary-500/60",
};

/** Contêiner base de cards. */
export function Card({ tone = "default", className, ...rest }: HTMLAttributes<HTMLDivElement> & { tone?: CardTone }) {
  return <div className={cn("rounded-card", tones[tone], className)} {...rest} />;
}
