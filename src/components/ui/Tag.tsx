import type { ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

type TagTone = "primary" | "secondary" | "neutral" | "warning";

const tones: Record<TagTone, string> = {
  primary: "bg-primary-500 text-neutral-50",
  secondary: "bg-secondary-500 text-neutral-950",
  neutral: "bg-white/10 text-fg",
  warning: "bg-warning-500 text-neutral-950",
};

const sizes = {
  sm: "px-3 py-1 text-label3",
  // Rótulo de seção ("Resumo", "Seus grupos" em dashboard.jpeg)
  lg: "px-4 py-1.5 text-body3 font-medium",
};

/** Etiqueta em pílula (ex.: "Grupo 01", "Atual", "Rascunho"). */
export function Tag({
  tone = "primary",
  size = "sm",
  children,
  className,
}: {
  tone?: TagTone;
  size?: keyof typeof sizes;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full", sizes[size], tones[tone], className)}>
      {children}
    </span>
  );
}

/** Etiqueta de filtro ativo, removível. */
export function FilterChip({ children, onRemove }: { children: ReactNode; onRemove: () => void }) {
  return (
    <span className="tema-escuro inline-flex items-center gap-1 rounded-full border border-primary-200/50 bg-primary-950 py-1 pr-1 pl-3 text-label2 font-semibold text-primary-50">
      {children}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remover filtro ${typeof children === "string" ? children : ""}`.trim()}
        className="rounded-full p-0.5 hover:bg-white/10"
      >
        <X size={14} />
      </button>
    </span>
  );
}
