import type { SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Lista de opções com o visual dos campos (redesign). Continua sendo um
 * <select> nativo: teclado, leitor de tela e o seletor do sistema no celular.
 */
export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={cn("relative block", className)}>
      <select
        {...rest}
        className="h-11 w-full cursor-pointer appearance-none rounded-xl border border-border-strong bg-field pr-10 pl-4 text-body3 text-fg transition-colors hover:border-fg-muted focus:border-primary-300 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {children}
      </select>
      <ChevronDown aria-hidden size={16} className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-fg-muted" />
    </span>
  );
}
