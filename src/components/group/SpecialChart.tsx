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
      <div role="radiogroup" aria-label="Tipo de chart" className="inline-flex rounded-full border border-fg-muted/40 bg-segment p-0.5">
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
                on ? (m === "semanal" ? "bg-primary-500 text-neutral-50" : "bg-move-new text-neutral-950") : "text-fg-muted hover:text-fg",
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
          className="inline-flex items-center gap-1 rounded-full border border-primary-300 px-3 py-0.5 text-xs font-bold text-primary-200 transition-colors hover:bg-primary-500 hover:text-neutral-50"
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
  return (
    <div className="min-w-0">
      <div className="h-6">{toggle}</div>
      {/* Banner do chart especial (03/12): gradiente fixo, escuro também no modo claro. */}
      <div className="tema-escuro mt-3 rounded-card bg-[radial-gradient(120%_140%_at_0%_0%,#ff5fae55,transparent_55%),linear-gradient(120deg,#5a0aa0,#1d0438)] px-5 py-5 text-neutral-50 sm:px-7">
        <p className="font-mono text-xs font-bold tracking-widest text-secondary-500 uppercase">Chart especial</p>
        <h2 className="mt-1 font-display text-[2.25rem] leading-tight font-extrabold sm:text-[2.75rem]">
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
        <span className="font-mono text-label2 text-fg/90">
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
          className="p-4!"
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
          <EditionsCalendar
            lists={lists}
            kind={kind}
            period={period}
            onSelect={(k, i) => {
              onSelect(k, i);
              setOpen(false);
            }}
          />
        </Popover>
        </div>
      </div>
    </div>
  );
}

const MONTH_SHORT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

/**
 * "Edições" (decidido em 01/12/2026): Meio do ano e Fim de ano em cima (sem o ano),
 * os meses no meio e os anos embaixo. O ano escolhido vale para os três; mês ou
 * especial que o grupo ainda não tem fica apagado.
 */
function EditionsCalendar({
  lists,
  kind,
  period,
  onSelect,
}: {
  lists: Record<SpecialKind, SpecialPeriod[]>;
  kind: SpecialKind;
  period: SpecialPeriod;
  onSelect: (kind: SpecialKind, index: number) => void;
}) {
  const years = [...new Set((Object.values(lists) as SpecialPeriod[][]).flat().map((p) => p.year))].sort((a, b) => a - b);
  const [year, setYear] = useState(period.year);
  const find = (k: SpecialKind, y: number, month?: number) => lists[k].findIndex((p) => p.year === y && (month === undefined || p.month === month));
  const chip = (on: boolean) =>
    cn(
      "rounded-full border px-3 py-1.5 text-label2 transition-colors disabled:cursor-not-allowed disabled:opacity-35",
      on ? "border-transparent bg-move-new font-bold text-neutral-950" : "border-white/20 hover:border-fg",
    );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {(["meio-do-ano", "fim-de-ano"] as const).map((k) => {
          const i = find(k, year);
          return (
            <button key={k} type="button" disabled={i < 0} onClick={() => onSelect(k, i)} aria-pressed={kind === k && period.year === year} className={chip(kind === k && period.year === year)}>
              {SPECIAL_KIND_LABEL[k]}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-4 gap-1.5" role="group" aria-label={`Meses de ${year}`}>
        {MONTH_SHORT.map((m, n) => {
          const i = find("mensal", year, n + 1);
          const on = kind === "mensal" && period.year === year && period.month === n + 1;
          return (
            <button
              key={m}
              type="button"
              disabled={i < 0}
              onClick={() => onSelect("mensal", i)}
              aria-pressed={on}
              className={cn(
                "rounded-lg py-1.5 text-label2 transition-colors disabled:cursor-not-allowed disabled:opacity-35",
                on ? "bg-move-new font-bold text-neutral-950" : "bg-white/5 hover:bg-white/10",
              )}
            >
              {m}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2 border-t border-white/10 pt-3" role="group" aria-label="Ano">
        {years.map((y) => (
          <button
            key={y}
            type="button"
            aria-pressed={y === year}
            onClick={() => {
              setYear(y);
              // Num especial do ano (Meio ou Fim de ano), trocar o ano já abre o mesmo especial daquele ano.
              if (kind !== "mensal") {
                const i = find(kind, y);
                if (i >= 0) onSelect(kind, i);
              }
            }}
            className={cn("rounded-full border px-3 py-1 font-mono text-label2", y === year ? "border-secondary-500 text-secondary-500" : "border-white/20 hover:border-fg")}
          >
            {y}
          </button>
        ))}
      </div>
    </div>
  );
}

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
