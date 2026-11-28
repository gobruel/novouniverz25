"use client";

import { useRef, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";

export interface TabItem<T extends string> {
  value: T;
  label: string;
  /** Aba planejada mas fora da fase atual. */
  comingSoon?: boolean;
}

interface Props<T extends string> {
  label: string;
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  idPrefix: string;
}

/** Abas sublinhadas do Grupo (CHARTS, FEED, ...). */
export function Tabs<T extends string>({ label, items, value, onChange, idPrefix }: Props<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const enabled = items.map((it, i) => (it.comingSoon ? -1 : i)).filter((i) => i >= 0);

  function onKeyDown(e: KeyboardEvent, index: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const pos = enabled.indexOf(index);
    const next = enabled[(pos + (e.key === "ArrowRight" ? 1 : -1) + enabled.length) % enabled.length];
    onChange(items[next].value);
    refs.current[next]?.focus();
  }

  return (
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-white/5 [scrollbar-width:none] sm:gap-4 [&::-webkit-scrollbar]:hidden">
      {items.map((it, i) => {
        const selected = it.value === value;
        return (
          <button
            key={it.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={`${idPrefix}-tab-${it.value}`}
            role="tab"
            type="button"
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel-${it.value}`}
            aria-disabled={it.comingSoon || undefined}
            tabIndex={selected ? 0 : -1}
            onClick={() => !it.comingSoon && onChange(it.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              "relative shrink-0 px-3 pt-2 pb-3 text-label1 font-bold tracking-wide uppercase transition-colors",
              selected
                ? // Brilho roxo saindo do sublinhado (grupo.jpeg, perfil de usuário.jpeg).
                "bg-gradient-to-t from-primary-500/40 to-transparent text-fg after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-primary-500"
                : "text-fg-muted hover:text-fg",
              it.comingSoon && "cursor-not-allowed opacity-50 hover:text-fg-muted",
            )}
          >
            {it.label}
            {it.comingSoon ? (
              <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 align-middle text-[10px] font-semibold normal-case">
                em breve
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
