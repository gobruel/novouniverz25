import { X } from "lucide-react";
import type { ChartRow } from "@/data/group-chart";
import { chartRunCells, debutOf, topThresholds, weeksInTop, type ChartRunCellKind } from "@/domain/chart-view";
import type { Week } from "@/domain/types";
import { cn } from "@/lib/cn";
import { formatNumericDay, formatShortDay } from "@/lib/format";

/*
 * Chart Run: esta semana pintada de roxo, pico com contorno
 * grosso, semanas no #1 em ouro ("Pico #1"), fora em cinza e as outras semanas só com um
 * contorno fino (sem entrar na legenda).
 */
const CELL_STYLE: Record<ChartRunCellKind, string> = {
  history: "border border-fg-muted/50 text-fg",
  current: "bg-primary-500 text-neutral-50",
  peak: "border-2 border-fg text-fg",
  "peak-one": "bg-move-new text-neutral-950",
  out: "bg-neutral-700 text-fg-muted",
};

const LEGEND: { kind: ChartRunCellKind; label: string }[] = [
  { kind: "current", label: "Esta semana" },
  { kind: "peak", label: "Pico" },
  { kind: "peak-one", label: "Pico #1" },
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

  return (
    <div id={id} className="mt-6 grid gap-8 md:grid-cols-[13rem_1fr] md:gap-0">
      <section aria-label="Estreia e semanas no chart" className="md:border-r md:border-white/10 md:pr-6">
        <p className="text-center">
          <span className="text-body3">
            Estreia <b className="font-extrabold text-primary-300">#{debut.position}</b>
          </span>
          {debutWeek ? (
            <span className="block font-mono text-xs text-fg/70">
              Semana #{debut.weekIndex + 1} · {formatShortDay(debutWeek.start)}
            </span>
          ) : null}
        </p>
        <dl className="mx-auto mt-4 flex max-w-[10.5rem] flex-wrap justify-center gap-2">
          {thresholds.map((n) => (
            <div key={n} className="flex w-[5rem] flex-col items-center rounded-lg bg-white/[0.03] py-3">
              <dt className="order-2 mt-1 text-label2 font-bold uppercase">Top {n}</dt>
              <dd className="text-[2rem] leading-none font-extrabold text-primary-300 tabular-nums">
                {String(weeksInTop(entry.chartRun, n)).padStart(2, "0")}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-center text-xs text-fg/70">Semanas no chart</p>
      </section>

      <div className="min-w-0 md:pl-6">
        <section aria-labelledby={`${id}-run`}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h4 id={`${id}-run`} className="text-body3 tracking-wide uppercase">
              Chart-Run
            </h4>
            <ul aria-label="Legenda do Chart Run" className="order-3 flex basis-full flex-wrap gap-x-3 gap-y-1 lg:order-2 lg:basis-auto">
              {LEGEND.map((l) => (
                <li key={l.kind} className="inline-flex items-center gap-1 text-xs text-fg/90">
                  <span aria-hidden className={cn("inline-block size-3 rounded-[2px]", CELL_STYLE[l.kind])} />= {l.label}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={onClose}
              className="order-2 -my-1 ml-auto inline-flex items-center gap-2 rounded-full px-2 py-1 text-label2 tracking-wide uppercase text-fg/90 hover:text-fg lg:order-3"
            >
              Fechar <X aria-hidden size={14} />
            </button>
          </div>
          <ol aria-label={`Posições de ${item.name}, semana a semana`} className="mt-5 flex flex-wrap gap-1">
            {cells.map((cell) => {
              const out = cell.position === null;
              const week = weeks[cell.weekIndex];
              // Dentro: "Semana #X: 03/07/26". Fora: "Semana #X – Semana #Y".
              const label = out
                ? cell.lastWeekIndex > cell.weekIndex
                  ? `Semana #${cell.weekIndex + 1} – Semana #${cell.lastWeekIndex + 1}`
                  : `Semana #${cell.weekIndex + 1}`
                : `Semana #${cell.weekIndex + 1}${week ? `: ${formatNumericDay(week.start)}` : ""}`;
              const what = out ? "fora do chart" : `${cell.position}º lugar`;
              return (
                <li key={cell.weekIndex}>
                  <span
                    title={label}
                    className={cn(
                      "inline-flex size-6 items-center justify-center rounded-[3px] text-[0.75rem] font-extrabold tabular-nums",
                      // Esta semana no #1 fica em ouro; no pico (fora do #1), ganha o contorno grosso.
                      cell.kind === "current" && cell.position === 1 ? CELL_STYLE["peak-one"] : CELL_STYLE[cell.kind],
                      cell.kind === "current" && cell.position === 1 && "ring-2 ring-primary-500 ring-offset-2 ring-offset-surface",
                      cell.kind === "current" && cell.isPeak && cell.position !== 1 && "border-2 border-fg",
                    )}
                  >
                    <span aria-hidden>{out ? (cell.outWeeks === 1 ? "–" : `${cell.outWeeks}x`) : cell.position}</span>
                    <span className="sr-only">
                      {label}: {what}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </div>
  );
}
