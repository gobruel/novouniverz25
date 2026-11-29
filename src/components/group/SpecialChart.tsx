"use client";

import { useState } from "react";
import { ArrowRight, ChevronDown, Sparkles } from "lucide-react";
import { Tag } from "@/components/ui/Tag";
import { EmptyState } from "@/components/ui/EmptyState";
import { Popover } from "@/components/ui/Popover";
import { SPECIAL_KIND_LABEL, type SpecialEdition } from "@/data/special-charts";
import { cn } from "@/lib/cn";

export type ChartMode = "semanal" | "especial";

/**
 * Semanal / Especial, no lugar da etiqueta "Atual" (teste do redesign, 29/11/2026).
 * Semanal ativo em roxo (a cor da etiqueta "Atual"); Especial ativo em ouro (a cor do #1).
 */
export function ChartModeToggle({
  mode,
  onChange,
  isLatest,
  onGoLatest,
}: {
  mode: ChartMode;
  onChange: (m: ChartMode) => void;
  isLatest?: boolean;
  /** Fora da semana mais recente, "Ir para atual" volta para ela. */
  onGoLatest?: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <div role="radiogroup" aria-label="Tipo de chart" className="inline-flex rounded-full border border-fg-muted/40 bg-[#10002a] p-0.5">
        {(["semanal", "especial"] as const).map((m) => {
          const on = mode === m;
          return (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(m)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-bold transition-colors",
                on ? (m === "semanal" ? "bg-primary-500 text-fg" : "bg-move-new text-neutral-950") : "text-fg-muted hover:text-fg",
              )}
            >
              {m === "semanal" ? "Semanal" : "Especial"}
            </button>
          );
        })}
      </div>
      {mode === "semanal" && isLatest ? <Tag className="py-0.5">Atual</Tag> : null}
      {mode === "semanal" && !isLatest && onGoLatest ? (
        <button
          type="button"
          onClick={onGoLatest}
          className="inline-flex items-center gap-1 rounded-full border border-primary-300 px-3 py-0.5 text-xs font-bold text-primary-200 transition-colors hover:bg-primary-500 hover:text-fg"
        >
          Ir para atual <ArrowRight aria-hidden size={13} />
        </button>
      ) : null}
    </div>
  );
}

/** Cabeçalho do chart especial: título, período e o botão "Edições" (no lugar de semana e Histórico). */
export function SpecialHeader({
  editions,
  edition,
  onSelect,
  toggle,
}: {
  editions: SpecialEdition[];
  edition: SpecialEdition;
  onSelect: (id: string) => void;
  toggle: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-w-0">
      <div className="h-6">{toggle}</div>
      <h2 className="mt-2 font-display text-[2.25rem] leading-tight font-extrabold sm:text-[2.75rem]">
        {edition.title} <span className="text-move-new">{edition.highlight}</span>
      </h2>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <span className="font-mono text-label2 text-fg/90">
          {edition.from} – {edition.to}
        </span>
        <Popover
          open={open}
          onOpenChange={setOpen}
          label="Edições especiais"
          align="start"
          width="w-80"
          className="p-2!"
          trigger={(props) => (
            <button
              type="button"
              {...props}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-move-new px-4 text-xs font-bold tracking-wide text-neutral-950 uppercase hover:brightness-110"
            >
              Edições <ChevronDown aria-hidden size={16} />
            </button>
          )}
        >
          <ul className="flex flex-col">
            {editions.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(e.id);
                    setOpen(false);
                  }}
                  aria-current={e.id === edition.id || undefined}
                  className={cn(
                    "flex w-full flex-col rounded-lg px-3 py-2 text-left hover:bg-white/5",
                    e.id === edition.id && "bg-white/10",
                  )}
                >
                  <span className="text-body3 font-bold">
                    {e.title} {e.highlight}
                  </span>
                  <span className="font-mono text-xs text-fg-muted">
                    {SPECIAL_KIND_LABEL[e.kind]} · {e.from} – {e.to}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Popover>
      </div>
    </div>
  );
}

/** Enquanto o cálculo não existe, o lugar do ranking avisa (o resto da tela não muda). */
export function SpecialChartPending({ edition }: { edition: SpecialEdition }) {
  return (
    <EmptyState
      icon={<Sparkles size={36} />}
      title={`${edition.title} ${edition.highlight}: em preparação`}
      description="O chart especial soma plays e pontos de todas as semanas do período e monta um chart novo. O cálculo ainda está sendo definido."
    />
  );
}
