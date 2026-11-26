import { cn } from "@/lib/cn";

/**
 * Logotipo provisório: aproximação em texto do logo do Figma
 * ("UNIVER" branco + "25" roxo). Substituir pelo SVG exportado do Figma.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <span
      aria-label="UNIVER25"
      role="img"
      className={cn("inline-flex items-baseline font-display text-[1.75rem] leading-none tracking-tight not-italic", className)}
    >
      <span aria-hidden className="font-extrabold text-fg">
        UNIVER
      </span>
      <span aria-hidden className="font-extrabold text-primary-500">
        25
      </span>
    </span>
  );
}
