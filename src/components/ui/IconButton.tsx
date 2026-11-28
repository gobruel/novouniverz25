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
        size === "md" ? "size-10" : "size-9",
        active
          ? "border-primary-300 bg-primary-300/15 text-primary-300"
          : "border-border-strong text-fg-muted hover:border-fg-muted hover:text-fg",
        "disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border-strong disabled:hover:text-fg-muted",
        className,
      )}
      {...rest}
    >
      {icon}
      {dot ? <span aria-hidden className="absolute top-2 right-2 size-2 rounded-full bg-error-500" /> : null}
    </button>
  );
}
