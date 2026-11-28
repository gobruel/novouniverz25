import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Nome acessível obrigatório: o botão só tem ícone. */
  label: string;
  icon: ReactNode;
  active?: boolean;
  size?: "sm" | "md";
  /** Ponto vermelho de novidade (ex.: notificações). */
  dot?: boolean;
}

/** Botão redondo de contorno (componentes principais.jpeg, coluna dos sinos). */
export function IconButton({ label, icon, active, size = "md", dot, className, type = "button", ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full border transition-colors",
        size === "md" ? "size-11" : "size-9",
        active
          ? "border-2 border-secondary-500 bg-secondary-500/15 text-secondary-500"
          : "border-fg-muted/50 text-fg hover:border-secondary-500 hover:text-secondary-500",
        "disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-fg-muted/50 disabled:hover:text-fg",
        className,
      )}
      {...rest}
    >
      {icon}
      {dot ? <span aria-hidden className="absolute top-2 right-2 size-2 rounded-full bg-error-500" /> : null}
    </button>
  );
}
