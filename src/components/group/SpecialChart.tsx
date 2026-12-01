"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, Sparkles } from "lucide-react";
import { Tag } from "@/components/ui/Tag";
import { EmptyState } from "@/components/ui/EmptyState";
import { Popover } from "@/components/ui/Popover";
import { IconButton } from "@/components/ui/IconButton";
import { SPECIAL_KIND_LABEL, brDay, periodTitle, type SpecialResult } from "@/data/special-charts";
import type { SpecialKind, SpecialPeriod } from "@/domain/special-charts";
import { cn } from "@/lib/cn";
export type ChartMode = "semanal" | "especial";

/**
 * Semanal / Especial, no lugar da etiqueta "Atual".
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

/** Cabeçalho do chart especial: título, período, setas entre edições do mesmo tipo e o botão "Edições". */
export function SpecialHeader({
  lists,
  kind,
  index,
  onSelect,
  toggle,
}: {
  /** Edições por tipo, da mais antiga para a mais recente. */
  lists: Record<SpecialKind, SpecialPeriod[]>;
  kind: SpecialKind;
  index: number;
  onSelect: (kind: SpecialKind, index: number) => void;
  toggle: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const list = lists[kind];
  const period = list[index];
  const { title, highlight } = periodTitle(period);
  const monthly = kind === "mensal";
  const kinds = (["fim-de-ano", "meio-do-ano", "mensal"] as const).filter((k) => lists[k].length > 0);
  return (
    <div className="min-w-0">
      <div className="h-6">{toggle}</div>
      <h2 className="mt-2 font-display text-[2.25rem] leading-tight font-extrabold sm:text-[2.75rem]">
        {title} <span className="text-move-new">{highlight}</span>
      </h2>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <IconButton
          size="sm"
          label={monthly ? "Mês anterior" : "Ano anterior"}
          icon={<ArrowLeft size={16} />}
          disabled={index === 0}
          onClick={() => onSelect(kind, index - 1)}
        />
        {/* Seletor de período (mês e ano, ou só o ano), para pular direto com muitas edições. */}
        <label className="relative inline-flex items-center">
          <span className="sr-only">{monthly ? "Escolher mês e ano" : "Escolher ano"}</span>
          <select
            value={index}
            onChange={(e) => onSelect(kind, Number(e.target.value))}
            title={`${brDay(period.from)} – ${brDay(period.to)}`}
            className="h-9 appearance-none rounded-full border border-fg-muted/40 bg-[#10002a] pr-8 pl-3 font-mono text-label2 text-fg/90 hover:border-fg"
          >
            {list.map((p, i) => {
              const t = periodTitle(p);
              return (
                <option key={p.id} value={i}>
                  {monthly ? `${t.title} ${t.highlight}` : t.highlight}
                </option>
              );
            })}
          </select>
          <ChevronDown aria-hidden size={14} className="pointer-events-none absolute right-3 text-fg-muted" />
        </label>
        <span className="font-mono text-label2 text-fg-muted">
          {brDay(period.from)} – {brDay(period.to)}
        </span>
        <IconButton
          size="sm"
          label={monthly ? "Próximo mês" : "Próximo ano"}
          icon={<ArrowRight size={16} />}
          disabled={index === list.length - 1}
          onClick={() => onSelect(kind, index + 1)}
        />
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
            {kinds.map((k) => (
              <li key={k}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(k, lists[k].length - 1);
                    setOpen(false);
                  }}
                  aria-current={k === kind || undefined}
                  className={cn("flex w-full flex-col rounded-lg px-3 py-2 text-left hover:bg-white/5", k === kind && "bg-white/10")}
                >
                  <span className="text-body3 font-bold">{SPECIAL_KIND_LABEL[k]}</span>
                  <span className="font-mono text-xs text-fg-muted">{KIND_HINT[k]}</span>
                </button>
              </li>
            ))}
          </ul>
        </Popover>
      </div>
    </div>
  );
}

const KIND_HINT: Record<SpecialKind, string> = {
  "fim-de-ano": "1/1 a 31/12, um por ano",
  "meio-do-ano": "1/1 a 30/6, um por ano",
  mensal: "Um chart por mês",
};

/** Antes do fim do período: o aviso de quando o especial sai. Depois, sem itens: estado vazio. */
export function SpecialChartEmpty({
  result,
  pendingText = "O especial soma os pontos dos charts semanais do período (desempate pelos plays). Ele sai quando fecha a última semana do período.",
}: {
  result: Pick<SpecialResult, "status" | "period">;
  pendingText?: string;
}) {
  const { title, highlight } = periodTitle(result.period);
  if (result.status === "pending") {
    return (
      <EmptyState
        icon={<Sparkles size={36} />}
        title={`${title} ${highlight} sai em ${brDay(result.period.releaseDay)}`}
        description={pendingText}
      />
    );
  }
  return <EmptyState icon={<Sparkles size={36} />} title={`${title} ${highlight}: sem itens`} description="Nenhum item entrou nos charts semanais deste período." />;
}
