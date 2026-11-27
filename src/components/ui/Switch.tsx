"use client";

import { cn } from "@/lib/cn";

/** Interruptor (ex.: fechar ou abrir novas entradas). */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "border-secondary-500 bg-secondary-500" : "border-fg-muted/60 bg-field",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "inline-block size-5 rounded-full transition-transform",
          checked ? "translate-x-6 bg-neutral-950" : "translate-x-1 bg-fg-muted",
        )}
      />
    </button>
  );
}
