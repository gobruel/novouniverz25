"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowUpRight, CalendarRange, X } from "lucide-react";
import type { ChartRow } from "@/data/group-chart";
import { chartRunCells, debutOf, topThresholds, weeksInTop, type ChartRunCellKind } from "@/domain/chart-view";
import type { Week } from "@/domain/types";
import { cn } from "@/lib/cn";
import { formatNumericDay } from "@/lib/format";

/*
 * Chart Run (03/12, opção A): sem contornos. Semanas no chart em roxo, #1 em ouro,
 * pico (de quem nunca foi #1) em lilás claro, esta semana em lima, fora em cinza.
 */
const CELL_STYLE: Record<ChartRunCellKind, string> = {
  history: "bg-[#9b4dde] text-neutral-50",
  current: "bg-secondary-500 text-neutral-950",
  peak: "bg-primary-50 text-primary-950",
  "peak-one": "bg-move-new text-neutral-950",
  out: "bg-neutral-500 text-neutral-200 italic",
};

const TOOLTIP =
  "pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 rounded-lg bg-neutral-50 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-neutral-950 shadow-lg";

const LEGEND: { kind: ChartRunCellKind; label: string }[] = [
  { kind: "history", label: "No chart" },
  { kind: "peak-one", label: "#1" },
  { kind: "peak", label: "Pico" },
  { kind: "current", label: "Esta semana" },
  { kind: "out", label: "Fora" },
];

/** Expansão do item: estreia, semanas no Top N e Chart Run (interação item - chart run.jpeg). Os ouvintes ficam nos avatares da linha. */
export function ChartItemDetails({
  id,
  row,
  weeks,
  weekIndex,
  chartSize,
  onClose,
}: {
  id: string;
  row: ChartRow;
  weeks: Week[];
  weekIndex: number;
  chartSize: number;
  onClose: () => void;
}) {
  const { entry, item } = row;
  const debut = debutOf(entry, weekIndex);
  const debutWeek = weeks[debut.weekIndex];
  const cells = chartRunCells(entry, weekIndex);
  const thresholds = topThresholds(chartSize);
  // Clique num quadrado: mostra a faixa daquela semana logo abaixo (não sai da página).
  const [picked, setPicked] = useState<number | null>(null);
  const pathname = usePathname();
  const search = useSearchParams();
  const rangeOf = (from: number, to: number) => {
    const a = weeks[from];
    const b = weeks[to];
    return a && b ? `${formatNumericDay(a.start)} – ${formatNumericDay(b.end)}` : "";
  };
  const weekHref = (i: number) => {
    const p = new URLSearchParams(search.toString());
    p.set("semana", weeks[i].id);
    p.set("item", item.id);
    return `${pathname}?${p.toString()}`;
  };
  const pickedCell = cells.find((c) => c.weekIndex === picked) ?? null;

  return (
    <div id={id} className="mt-6 grid gap-8 md:grid-cols-[13rem_1fr] md:gap-0">
      <section aria-label="Estreia e semanas no chart" className="md:border-r md:border-white/10 md:pr-6">
        <p className="flex flex-col items-center text-center">
          <span className="inline-flex items-center gap-1.5 text-body3 leading-none">
            Estreia <b className="font-extrabold text-primary-300">#{debut.position}</b>
          </span>
          {debutWeek ? (
            <span className="group/debut relative mt-1.5 inline-block cursor-default font-mono text-xs text-fg/70">
              Semana {debut.weekIndex + 1}
              <span className="sr-only"> ({rangeOf(debut.weekIndex, debut.weekIndex)})</span>
              <span aria-hidden className={TOOLTIP + " group-hover/debut:block"}>
                {rangeOf(debut.weekIndex, debut.weekIndex)}
              </span>
            </span>
          ) : null}
        </p>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-body3 leading-none">
          <CalendarRange aria-hidden size={16} className="shrink-0" />
          Semanas no chart
        </p>
        <dl className="mx-auto mt-2 flex max-w-[10.5rem] flex-wrap justify-center gap-2">
          {thresholds.map((n) => (
            <div key={n} className="flex w-[5rem] flex-col items-center rounded-lg bg-white/[0.03] py-3">
              <dt className="order-2 mt-1 text-label2 font-bold uppercase">Top {n}</dt>
              <dd className="text-[2rem] leading-none font-extrabold text-primary-300 tabular-nums">
                {String(weeksInTop(entry.chartRun, n)).padStart(2, "0")}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="min-w-0 md:pl-6">
        <section aria-labelledby={`${id}-run`}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h4 id={`${id}-run`} className="text-body3 tracking-wide uppercase">
              Chart-Run
            </h4>
            <ul aria-label="Legenda do Chart Run" className="order-3 flex basis-full flex-wrap gap-x-3 gap-y-1 md:order-2 md:basis-auto md:flex-1">
              {LEGEND.map((l) => (
                <li key={l.kind} className="inline-flex items-center gap-1.5 text-xs text-fg/55">
                  <span aria-hidden className={cn("inline-block size-2.5 rounded-[2px] opacity-80", CELL_STYLE[l.kind])} />
                  {l.label}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={onClose}
              className="order-2 -my-1 ml-auto inline-flex items-center gap-2 rounded-full px-2 py-1 text-label2 tracking-wide uppercase text-fg/90 hover:text-fg md:order-3"
            >
              Fechar <X aria-hidden size={14} />
            </button>
          </div>
          <ol aria-label={`Posições de ${item.name}, semana a semana`} className="mt-5 flex flex-wrap gap-1.5">
            {cells.map((cell) => {
              const out = cell.position === null;
              // Hover: só o intervalo de datas (fora: do começo ao fim do período fora).
              const range = rangeOf(cell.weekIndex, cell.lastWeekIndex);
              const label = out ? `Fora · ${range}` : `Semana #${cell.weekIndex + 1} · ${range}`;
              const what = out ? "fora do chart" : `${cell.position}º lugar`;
              return (
                <li key={cell.weekIndex} className="group/cell relative">
                  <button
                    type="button"
                    aria-pressed={picked === cell.weekIndex}
                    onClick={() => setPicked((p) => (p === cell.weekIndex ? null : cell.weekIndex))}
                    className={cn(
                      picked === cell.weekIndex && "ring-2 ring-fg ring-offset-2 ring-offset-surface",
                      "inline-flex size-8 items-center justify-center rounded-md text-[0.8125rem] tabular-nums transition-transform group-hover/cell:-translate-y-0.5",
                      cell.position === 1 ? "font-extrabold" : "font-normal",
                      // Esta semana no #1 fica em ouro.
                      cell.kind === "current" && cell.position === 1 ? CELL_STYLE["peak-one"] : CELL_STYLE[cell.kind],
                    )}
                  >
                    <span aria-hidden>{out ? `${cell.outWeeks}x` : cell.position}</span>
                    <span className="sr-only">
                      {label}: {what}
                    </span>
                  </button>
                  <span aria-hidden className={TOOLTIP + " group-hover/cell:block"}>
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>
          {pickedCell ? (
            <div role="status" className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-white/[0.05] px-4 py-2.5 text-label2">
              {pickedCell.position === null ? (
                <b className="font-extrabold">{pickedCell.outWeeks > 1 ? `Fora por ${pickedCell.outWeeks} semanas` : "Fora do chart"}</b>
              ) : (
                <Link href={weekHref(pickedCell.weekIndex)} className="font-extrabold underline-offset-4 hover:text-secondary-500 hover:underline">
                  Semana #{pickedCell.weekIndex + 1}
                </Link>
              )}
              <span className="font-mono text-xs text-fg/70">{rangeOf(pickedCell.weekIndex, pickedCell.lastWeekIndex)}</span>
              {pickedCell.position !== null ? <span className="font-extrabold text-primary-300">#{pickedCell.position}</span> : null}
              {pickedCell.position !== null && weeks[pickedCell.weekIndex] ? (
                <Link
                  href={weekHref(pickedCell.weekIndex)}
                  aria-label={`Abrir o chart da semana #${pickedCell.weekIndex + 1}`}
                  title="Abrir o chart desta semana"
                  className="ml-auto inline-flex size-7 items-center justify-center rounded-full text-fg/80 hover:bg-white/10 hover:text-fg"
                >
                  <ArrowUpRight aria-hidden size={16} />
                </Link>
              ) : null}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
