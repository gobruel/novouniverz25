import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Spinner } from "./Spinner";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  // Verde cheio (componentes principais.jpeg, coluna 1)
  primary:
    "bg-secondary-500 text-neutral-950 hover:bg-secondary-200 active:ring-4 active:ring-secondary-500/30",
  // Secundário: superfície elevada (redesign: o verde fica só para a ação principal)
  secondary: "bg-surface-raised text-fg ring-1 ring-inset ring-border-strong hover:bg-[#3a1a5c]",
  // Contorno roxo-claro (ações de apoio dentro de cards)
  outline: "border border-primary-300/70 text-primary-300 hover:border-primary-300 hover:bg-primary-300/10",
  // Contorno neutro (ex.: "Voltar para grupos", "Não")
  ghost: "border border-border-strong text-fg hover:border-fg-muted hover:bg-white/5",
  // Ação destrutiva: fundo vermelho translúcido
  danger: "bg-error-500/15 text-[#ff8a8f] hover:bg-error-500/25",
};

/** Alturas 32/40/48; texto em peso Semibold (600). */
const sizes: Record<ButtonSize, string> = {
  sm: "h-8 px-4 text-[0.8125rem]",
  md: "h-10 px-5 text-[0.9375rem]",
  lg: "h-12 px-7 text-base",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md") {
  return cn(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-150 enabled:active:scale-[0.97]",
    // Desabilitado vira contorno apagado (não chama mais atenção que o botão principal).
    // Carregando (aria-busy) mantém a cor da variante.
    "disabled:cursor-not-allowed aria-busy:cursor-wait",
    "[&:disabled:not([aria-busy])]:border [&:disabled:not([aria-busy])]:border-fg-muted/40 [&:disabled:not([aria-busy])]:bg-transparent [&:disabled:not([aria-busy])]:text-fg-muted",
    variants[variant],
    sizes[size],
  );
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  disabled,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonClasses(variant, size), className)}
      {...rest}
    >
      {loading ? <Spinner size={16} /> : icon}
      {children}
    </button>
  );
}
