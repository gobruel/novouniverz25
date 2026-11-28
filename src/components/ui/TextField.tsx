"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Eye, EyeOff, Search } from "lucide-react";
import { cn } from "@/lib/cn";

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label: string;
  /** Esconde o rótulo visualmente, mantendo-o para leitores de tela. */
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
}

/** Campo escuro (componentes principais.jpeg: normal, foco roxo, preenchido). */
export function TextField({ label, hideLabel, hint, error, leading, trailing, className, id, ...rest }: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={inputId} className={cn("text-label1", hideLabel && "sr-only")}>
        {label}
      </label>
      <div
        className={cn(
          "flex h-12 items-center gap-2 rounded-xl border bg-field px-4 transition-colors",
          // Foco na borda do campo (não no input de dentro), no verde do foco do site.
          "focus-within:border-primary-300 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-secondary-500",
          error ? "border-error-500" : "border-neutral-700",
        )}
      >
        {leading}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="h-full min-w-0 flex-1 bg-transparent text-body3 text-fg placeholder:text-neutral-500 focus:outline-none"
          {...rest}
        />
        {trailing}
      </div>
      {error ? (
        <p id={`${inputId}-error`} className="text-label2 text-error-200">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-label2 text-fg-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function PasswordField(props: Omit<TextFieldProps, "type" | "trailing">) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      {...props}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
          aria-pressed={visible}
          className="-m-1.5 rounded-full p-1.5 text-fg-muted hover:text-fg"
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      }
    />
  );
}

/** Busca em pílula (Buscar no chart). */
export function SearchField({
  label,
  className,
  ...rest
}: { label: string } & Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "type">) {
  return (
    <div
      className={cn(
        "flex h-10 items-center gap-2 rounded-full border border-border-strong bg-surface-strong/60 px-4 transition-colors hover:border-fg-muted/60",
        // Foco na borda do campo (não no input de dentro), no verde do foco do site.
          "focus-within:border-primary-500 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-secondary-500",
        className,
      )}
    >
      <Search aria-hidden size={16} className="text-fg-muted" />
      <input
        type="search"
        aria-label={label}
        className="h-full min-w-0 flex-1 bg-transparent text-body3 placeholder:text-fg-muted focus:outline-none"
        {...rest}
      />
    </div>
  );
}
