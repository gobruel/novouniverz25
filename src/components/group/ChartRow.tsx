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
 * Um item do ranking (grupo.jpeg / perfil de usuário.jpeg). O "+" abre o Chart Run
 * (interação item - chart run.jpeg); o balão abre a Interação (interação item - chat.jpeg).
 * Aberto, o item vira um card: o espaçamento é o mesmo aberto ou fechado, para nada se mover.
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
  special = false,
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
  /** Chart especial: sem "+" (Chart Run) e sem movimento. */
  special?: boolean;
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

  const stats =
    shown.length > 0 ? (
      <dl className="grid w-fit gap-x-4 gap-y-1 sm:gap-x-7" style={{ gridTemplateColumns: `repeat(${shown.length}, minmax(2.75rem, auto))` }}>
        {shown.map((s) => (
          <div key={s} className="flex flex-col items-center text-center">
            <dt className="order-2 text-xs font-bold tracking-wide text-fg-muted uppercase">{STAT_LABEL[s]}</dt>
            <dd className="font-mono text-body3 font-bold tabular-nums sm:text-[1.0625rem]">{values[s]}</dd>
          </div>
        ))}
      </dl>
    ) : null;

  const comments = interaction?.comments ?? 0;
  const reactions = interaction?.reactions ?? 0;
  const chatButton = interaction ? (
    <button
      type="button"
      onClick={() => toggle("interaction")}
      aria-expanded={panel === "interaction"}
      aria-controls={interactionId}
      aria-label={`${panel === "interaction" ? "Fechar" : "Abrir"} interação de ${item.name}${comments ? ` (${comments} ${comments === 1 ? "comentário" : "comentários"})` : ""}${reactions ? ` (${reactions} ${reactions === 1 ? "reação" : "reações"})` : ""}`}
      className={cn(
        "relative inline-flex size-10 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
        panel === "interaction"
          ? "border-secondary-500 bg-white/10 text-secondary-500"
          : "border-fg-muted/40 text-fg-muted hover:border-fg hover:text-fg",
      )}
    >
      <MessageCircle aria-hidden size={18} />
      {comments + reactions > 0 ? (
        <span aria-hidden className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-secondary-500 px-1 text-xs font-bold text-neutral-950 tabular-nums">
          {comments + reactions}
        </span>
      ) : null}
    </button>
  ) : null;

  return (
    <li
      id={`item-${row.item.id}`}
      className={cn(
        "-mx-3 scroll-mt-28 rounded-card border-b px-3 py-5 transition-colors last:border-b-0 sm:-mx-6 sm:px-6",
        open ? "border-transparent bg-surface" : "border-white/5",
      )}
    >
      {/* Com o Chart Run ou a interação aberta, clicar no card (fora de botões e links) fecha o painel. */}
      <div
        className={cn("flex items-center gap-3 sm:gap-5", panel && "cursor-pointer")}
        onClick={(e) => {
          if (panel && !(e.target as HTMLElement).closest("button, a, input, textarea")) onPanelChange(null);
        }}
      >
        {special ? null : <button
          type="button"
          onClick={() => toggle("details")}
          aria-expanded={panel === "details"}
          aria-controls={detailsId}
          aria-label={`${panel === "details" ? "Fechar" : "Abrir"} detalhes de ${item.name}`}
          className={cn(
            "inline-flex size-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
            panel === "details"
              ? "border-secondary-500 bg-secondary-500 text-neutral-950"
              : "border-secondary-500 text-secondary-500 hover:bg-secondary-500/15",
          )}
        >
          {panel === "details" ? <Minus aria-hidden size={16} strokeWidth={2.5} /> : <Plus aria-hidden size={16} strokeWidth={2.5} />}
        </button>}
        <div className="flex w-10 shrink-0 flex-col items-center gap-1 sm:w-12">
          <span className="text-[1.5rem] leading-none font-black tabular-nums sm:text-[2.25rem]">
            {entry.position}
            <span className="sr-only">º lugar</span>
          </span>
          {special ? null : <MovementBadge movement={entry.movement} delta={entry.delta} />}
        </div>
        <CoverImage
          src={item.imageUrl}
          alt={item.name}
          category={category}
          className={cn("w-14 rounded-md sm:w-24", isFirst && "sm:w-40 lg:w-44")}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="min-w-0">
            <h3 title={item.name} className={cn("line-clamp-2 font-black break-words", isFirst ? "text-[1.125rem] sm:text-h4" : "text-base sm:text-[1.25rem]")}>
              {item.name}
            </h3>
            {item.artistName ? <p title={item.artistName} className="truncate text-[0.8125rem] text-fg/80 sm:text-body3">{item.artistName}</p> : null}
          </div>
          {/* Ouvintes só a partir do tablet (celular mais limpo, pedido em 01/12/2026). */}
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
          {/* Do tablet em diante os números ficam embaixo do nome em todas as linhas, como no #1 (12/12/2026). */}
          {stats ? <div className={cn("hidden md:block", !isFirst && "xl:hidden")}>{stats}</div> : null}
        </div>
        {/* Fora do #1, os números ao lado do nome só com largura de sobra (no tablet espremiam o nome). */}
        {!isFirst && stats ? <div className="hidden shrink-0 xl:block">{stats}</div> : null}
        {chatButton ? <div className="hidden md:block">{chatButton}</div> : null}
      </div>
      {stats || chatButton ? (
        <div className="mt-4 flex items-center justify-between gap-3 pl-10 md:hidden">
          {stats}
          {chatButton}
        </div>
      ) : null}
      {panel === "details" && !special ? (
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
