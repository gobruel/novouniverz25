import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Spinner } from "./Spinner";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  // Verde cheio (componentes principais.jpeg, coluna 1)
  primary:
    "bg-secondary-500 text-neutral-950 hover:bg-secondary-200 active:ring-4 active:ring-secondary-500/30",
  // Lilás
  secondary: "bg-primary-200 text-primary-950 hover:bg-primary-50",
  // Contorno verde
  outline:
    "border-2 border-secondary-500 text-secondary-500 hover:border-secondary-200 hover:text-secondary-200",
  // Contorno neutro (ex.: "Voltar para grupos", "Não")
  ghost: "border border-fg-muted/60 text-fg hover:border-fg hover:bg-white/5",
  // Ação destrutiva (estados de interface.jpeg)
  danger: "border-2 border-error-400 text-error-400 hover:bg-error-500/10",
};

/** Figma: texto dos botões em peso Medium (500) em todos os tamanhos. */
const sizes: Record<ButtonSize, string> = {
  sm: "h-8 px-4 text-[0.8125rem]",
  md: "h-11 px-6 text-base",
  lg: "h-14 px-8 text-lg",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md") {
  return cn(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium tracking-wide transition-[color,background-color,border-color,box-shadow,transform] duration-150 enabled:active:scale-[0.97]",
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
