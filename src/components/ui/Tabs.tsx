"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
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
  const listRef = useRef<HTMLDivElement | null>(null);
  // Abas que não cabem (12/12/2026): a borda do lado que ainda tem aba some num degradê, avisando que dá para arrastar.
  const [edges, setEdges] = useState({ left: false, right: false });
  const measure = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const left = el.scrollLeft > 2;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setEdges((e) => (e.left === left && e.right === right ? e : { left, right }));
  }, []);
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);
  // A aba escolhida sempre aparece inteira (só rola a fila de abas, nunca a página).
  useEffect(() => {
    const list = listRef.current;
    const tab = refs.current[items.findIndex((it) => it.value === value)];
    if (!list || !tab) return;
    const start = tab.getBoundingClientRect().left - list.getBoundingClientRect().left + list.scrollLeft;
    const end = start + tab.offsetWidth;
    if (start < list.scrollLeft) list.scrollTo({ left: start - 16 });
    else if (end > list.scrollLeft + list.clientWidth) list.scrollTo({ left: end - list.clientWidth + 16 });
  }, [items, value]);
  const fade = edges.left && edges.right ? "black 2.5rem, black calc(100% - 2.5rem)" : edges.right ? "black calc(100% - 2.5rem)" : edges.left ? "black 2.5rem" : "";
  const mask = fade ? `linear-gradient(to right, ${edges.left ? "transparent, " : ""}${fade}${edges.right ? ", transparent" : ""})` : undefined;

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
    <div
      ref={listRef}
      onScroll={measure}
      style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
      role="tablist"
      aria-label={label}
      className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-white/5 [scrollbar-width:none] sm:gap-4 [&::-webkit-scrollbar]:hidden">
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
              <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 align-middle text-xs font-semibold normal-case">
                em breve
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
