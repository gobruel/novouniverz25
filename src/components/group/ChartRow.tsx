"use client";

import { MessageCircle, Minus, Plus } from "lucide-react";
import { AvatarStack } from "@/components/ui/Avatar";
import { CoverImage } from "@/components/ui/CoverImage";
import { MovementBadge } from "@/components/ui/MovementBadge";
import type { ChartRow as ChartRowData } from "@/data/group-chart";
import type { ItemRef } from "@/services/feed";
import { STAT_KEYS, STAT_LABEL, type StatKey } from "@/domain/chart-view";
import type { Category, Week } from "@/domain/types";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { ChartItemDetails } from "./ChartItemDetails";
import { ItemInteraction } from "./ItemInteraction";

export type ChartRowPanel = "details" | "interaction";

/**
 * Um item do ranking (redesign). Uma grade só para todas as linhas: o #1 ganha
 * capa maior e fundo roxo suave, mas os números ficam nas mesmas colunas.
 * À direita, o "+" (Chart Run) e o balão (Interação). No celular, a linha fica
 * compacta: posição, capa, nome, uma linha de apoio e plays; o resto ao abrir.
 */
export function ChartRow({
  row,
  category,
  weeks,
  weekIndex,
  chartSize,
  hiddenStats,
  statKeys = STAT_KEYS,
  panel,
  onPanelChange,
  interaction,
}: {
  row: ChartRowData;
  category: Category;
  weeks: Week[];
  weekIndex: number;
  chartSize: number;
  hiddenStats: StatKey[];
  /** Números que este chart tem (o pessoal não tem pontos). */
  statKeys?: StatKey[];
  panel: ChartRowPanel | null;
  onPanelChange: (panel: ChartRowPanel | null) => void;
  /** Reações e comentários do item no grupo; sem isto, o balão não aparece (chart pessoal). */
  interaction?: { ref: ItemRef; comments: number; reactions: number };
}) {
  const { entry, item } = row;
  const isFirst = entry.position === 1;
  const detailsId = `detalhes-${item.id}`;
  const interactionId = `interacao-${item.id}`;
  const open = panel !== null;
  const shown = statKeys.filter((s) => !hiddenStats.includes(s));
  const values: Record<StatKey, string> = {
    plays: formatNumber(entry.plays),
    points: "points" in entry ? formatNumber(entry.points) : "",
    peak: `#${entry.peak}`,
    weeks: String(entry.weeksOnChart),
  };
  const toggle = (p: ChartRowPanel) => onPanelChange(panel === p ? null : p);

  // Celular: plays à direita; os outros números numa linha de apoio embaixo do nome.
  const mobileExtra = shown
    .filter((s) => s !== "plays")
    .map((s) => (s === "points" ? `${values.points} pts` : s === "peak" ? `pico ${values.peak}` : `${values.weeks} sem.`))
    .join(" · ");

  const comments = interaction?.comments ?? 0;
  const reactions = interaction?.reactions ?? 0;
  const count = comments + reactions;

  const roundBtn = "relative size-9 shrink-0 items-center justify-center rounded-full border transition-colors";

  return (
    <li
      className={cn(
        "-mx-2 rounded-xl px-2 transition-colors sm:-mx-4 sm:px-4",
        open ? "my-1 bg-surface py-1" : "border-b border-border last:border-b-0 hover:bg-surface/60",
        isFirst && !open && "bg-gradient-to-r from-primary-500/15 to-transparent",
      )}
    >
      <div className="flex items-center gap-3 py-3 sm:gap-4">
        <div className="flex w-9 shrink-0 flex-col items-center gap-1 sm:w-11">
          <span className={cn("leading-none font-extrabold tabular-nums", isFirst ? "text-[1.75rem] sm:text-[2rem]" : "text-[1.375rem] sm:text-[1.5rem]")}>
            {entry.position}
            <span className="sr-only">º lugar</span>
          </span>
          <MovementBadge movement={entry.movement} delta={entry.delta} />
        </div>
        <CoverImage
          src={item.imageUrl}
          alt={item.name}
          category={category}
          className={cn("rounded-lg", isFirst ? "w-16 sm:w-20" : "w-12 sm:w-14")}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 title={item.name} className={cn("line-clamp-2 font-bold break-words", isFirst ? "text-[1.125rem] sm:text-h4" : "text-base sm:text-[1.0625rem]")}>
            {item.name}
          </h3>
          {item.artistName ? <p title={item.artistName} className="truncate text-body3 text-fg-muted">{item.artistName}</p> : null}
          {row.listeners.length > 0 ? (
            <div className="hidden sm:block">
              <AvatarStack
                people={row.listeners.map((l) => l.user)}
                size="xs"
                max={7}
                label={`${row.listeners.length} ${row.listeners.length === 1 ? "ouvinte" : "ouvintes"}`}
              />
            </div>
          ) : null}
          {mobileExtra ? <p className="text-label2 text-fg-subtle md:hidden">{mobileExtra}</p> : null}
        </div>

        {shown.length > 0 ? (
          <dl
            className="hidden shrink-0 gap-x-5 md:grid lg:gap-x-7"
            style={{ gridTemplateColumns: `repeat(${shown.length}, 3rem)` }}
          >
            {shown.map((s) => (
              <div key={s} className="flex flex-col items-end text-right">
                <dt className="order-2 mt-1 text-caption text-fg-subtle">{STAT_LABEL[s]}</dt>
                <dd className="font-mono text-[1.0625rem] leading-none font-semibold tabular-nums">{values[s]}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {shown.includes("plays") ? (
          <div className="flex shrink-0 flex-col items-end md:hidden">
            <span className="font-mono text-base leading-none font-semibold tabular-nums">{values.plays}</span>
            <span className="mt-1 text-caption text-fg-subtle">{STAT_LABEL.plays}</span>
          </div>
        ) : null}

        <div className="flex shrink-0 items-center gap-1.5 sm:ml-2 sm:gap-2">
          {interaction ? (
            <button
              type="button"
              onClick={() => toggle("interaction")}
              aria-expanded={panel === "interaction"}
              aria-controls={interactionId}
              aria-label={`${panel === "interaction" ? "Fechar" : "Abrir"} interação de ${item.name}${comments ? ` (${comments} ${comments === 1 ? "comentário" : "comentários"})` : ""}${reactions ? ` (${reactions} ${reactions === 1 ? "reação" : "reações"})` : ""}`}
              className={cn(
                roundBtn,
                "hidden sm:inline-flex",
                panel === "interaction"
                  ? "border-primary-300 bg-primary-300/15 text-primary-300"
                  : "border-border-strong text-fg-muted hover:border-fg-muted hover:text-fg",
              )}
            >
              <MessageCircle aria-hidden size={17} />
              {count > 0 ? (
                <span aria-hidden className="absolute -top-1.5 -right-1.5 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-primary-300 px-1 text-xs font-bold text-bg tabular-nums">
                  {count}
                </span>
              ) : null}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => toggle("details")}
            aria-expanded={panel === "details"}
            aria-controls={detailsId}
            aria-label={`${panel === "details" ? "Fechar" : "Abrir"} detalhes de ${item.name}`}
            className={cn(
              roundBtn,
              "inline-flex size-8 sm:size-9",
              panel === "details"
                ? "border-primary-300 bg-primary-300 text-bg"
                : "border-border-strong text-fg-muted hover:border-fg-muted hover:text-fg",
            )}
          >
            {panel === "details" ? <Minus aria-hidden size={16} strokeWidth={2.5} /> : <Plus aria-hidden size={16} strokeWidth={2.5} />}
          </button>
        </div>
      </div>

      {/* Celular: o balão vai para dentro da linha aberta (Chart Run), sem ocupar a linha fechada. */}
      {interaction && panel === "details" ? (
        <div className="flex justify-end pb-1 sm:hidden">
          <button
            type="button"
            onClick={() => toggle("interaction")}
            aria-controls={interactionId}
            className="inline-flex items-center gap-1.5 rounded-full border border-border-strong px-3 py-1.5 text-label2 text-fg-muted"
          >
            <MessageCircle aria-hidden size={14} /> Interação{count > 0 ? ` (${count})` : ""}
          </button>
        </div>
      ) : null}
      {interaction && panel !== "details" && count > 0 ? (
        <button
          type="button"
          onClick={() => toggle("interaction")}
          aria-expanded={panel === "interaction"}
          aria-controls={interactionId}
          className="-mt-1 mb-2 ml-12 inline-flex items-center gap-1 text-label2 text-primary-300 sm:hidden"
        >
          <MessageCircle aria-hidden size={13} /> {count}
          <span className="sr-only"> interações em {item.name}</span>
        </button>
      ) : null}

      {panel === "details" ? (
        <ChartItemDetails
          id={detailsId}
          row={row}
          weeks={weeks}
          weekIndex={weekIndex}
          chartSize={chartSize}
          onClose={() => onPanelChange(null)}
        />
      ) : null}
      {panel === "interaction" && interaction ? (
        <ItemInteraction id={interactionId} itemRef={interaction.ref} itemName={item.name} onClose={() => onPanelChange(null)} />
      ) : null}
    </li>
  );
}
