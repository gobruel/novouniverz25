"use client";

import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

export function Checkbox({
  label,
  error,
  className,
  id,
  ...rest
}: { label: ReactNode; error?: ReactNode } & Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={inputId} className="flex cursor-pointer items-start gap-3 text-body3">
        <span className="relative mt-0.5 inline-flex size-5 shrink-0">
          <input
            id={inputId}
            type="checkbox"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${inputId}-error` : undefined}
            className={cn(
              "peer size-5 cursor-pointer appearance-none rounded-md border bg-field transition-colors checked:border-secondary-500 checked:bg-secondary-500",
              error ? "border-error-500" : "border-neutral-500",
            )}
            {...rest}
          />
          <Check aria-hidden size={14} strokeWidth={3} className="pointer-events-none absolute inset-0 m-auto hidden text-neutral-950 peer-checked:block" />
        </span>
        <span>{label}</span>
      </label>
      {error ? (
        <p id={`${inputId}-error`} className="text-label2 text-error-200">
          {error}
        </p>
      ) : null}
    </div>
  );
}
