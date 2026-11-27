"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Painel que abre abaixo de um botão (Filtro e Ajuda em filtro ranking 2.jpeg).
 * Fecha com Esc ou clique fora e devolve o foco ao botão.
 */
export function Popover({
  open,
  onOpenChange,
  trigger,
  children,
  label,
  align = "end",
  className,
  width = "w-[min(22rem,calc(100vw-2rem))]",
  mobileFullWidth = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Recebe as props de acessibilidade do botão que abre o painel. */
  trigger: (props: { "aria-expanded": boolean; "aria-controls": string; onClick: () => void }) => ReactNode;
  children: ReactNode;
  label: string;
  align?: "start" | "end";
  className?: string;
  /** Largura do painel (classe Tailwind). */
  width?: string;
  /** No celular, ocupa a largura do ancestral posicionado (ex.: a barra de ferramentas). */
  mobileFullWidth?: boolean;
}) {
  const id = useId();
  const wrapper = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointer(e: PointerEvent) {
      if (!wrapper.current?.contains(e.target as Node)) onOpenChange(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      onOpenChange(false);
      wrapper.current?.querySelector<HTMLElement>("[aria-controls]")?.focus();
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onOpenChange]);

  return (
    // mobileFullWidth: no celular o painel se ancora no ancestral posicionado mais
    // próximo (a barra inteira) e ocupa toda a largura dela, sem sair da tela.
    <div ref={wrapper} className={mobileFullWidth ? "sm:relative" : "relative"}>
      {trigger({ "aria-expanded": open, "aria-controls": id, onClick: () => onOpenChange(!open) })}
      <div
        id={id}
        role="dialog"
        aria-label={label}
        hidden={!open}
        className={cn(
          "absolute top-full z-30 mt-2 rounded-2xl border border-fg-muted/50 bg-bg p-6 shadow-2xl shadow-black/60",
          width,
          mobileFullWidth
            ? align === "end"
              ? "inset-x-0 sm:left-auto sm:right-0"
              : "inset-x-0 sm:right-auto sm:left-0"
            : align === "end"
              ? "right-0"
              : "left-0",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}
