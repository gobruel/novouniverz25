import { X } from "lucide-react";
import type { ChartRow } from "@/data/group-chart";
import { chartRunCells, debutOf, topThresholds, weeksInTop, type ChartRunCellKind } from "@/domain/chart-view";
import type { Week } from "@/domain/types";
import { cn } from "@/lib/cn";
import { formatShortDay } from "@/lib/format";

const CELL_STYLE: Record<ChartRunCellKind, string> = {
  history: "bg-primary-500 text-fg",
  current: "bg-primary-200 text-neutral-950",
  peak: "border-2 border-fg bg-transparent text-fg",
  "peak-one": "bg-move-new text-neutral-950",
  out: "bg-neutral-500 text-fg",
};

const LEGEND: { kind: ChartRunCellKind; label: string }[] = [
  { kind: "history", label: "Histórico" },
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

  return (
    <div id={id} className="mt-6 grid gap-8 border-t border-primary-700/60 pt-6 md:grid-cols-[14rem_1fr] md:gap-0">
      <section aria-label="Estreia e semanas no chart" className="md:border-r md:border-primary-500 md:pr-8">
        <p className="text-center">
          <span className="text-body1">
            Estreia <b className="font-extrabold text-primary-500">#{debut.position}</b>
          </span>
          {debutWeek ? (
            <span className="block font-mono text-label2 text-fg/80">
              Semana #{debut.weekIndex + 1} · {formatShortDay(debutWeek.start)}
            </span>
          ) : null}
        </p>
        <dl className="mt-5 grid grid-cols-2 gap-3">
          {topThresholds(chartSize).map((n) => (
            <div key={n} className="flex flex-col items-center rounded-xl bg-surface py-3">
              <dt className="order-2 mt-1 text-label1">Top {n}</dt>
              <dd className="font-mono text-[1.75rem] leading-none font-bold text-primary-500 tabular-nums">
                {String(weeksInTop(entry.chartRun, n)).padStart(2, "0")}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-center text-label2 text-fg/80">Semanas no chart</p>
      </section>

      <div className="min-w-0 md:pl-8">
        <section aria-labelledby={`${id}-run`}>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <h4 id={`${id}-run`} className="text-body1 tracking-wide uppercase">
              Chart Run
            </h4>
            <ul aria-label="Legenda do Chart Run" className="flex flex-wrap gap-x-3 gap-y-1">
              {LEGEND.map((l) => (
                <li key={l.kind} className="inline-flex items-center gap-1.5 text-[11px]">
                  <span aria-hidden className={cn("inline-block size-4 rounded-[3px]", CELL_STYLE[l.kind])} />
                  {l.label}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={onClose}
              className="ml-auto inline-flex items-center gap-2 text-body3 tracking-wide uppercase text-fg/90 hover:text-fg"
            >
              Fechar <X aria-hidden size={18} />
            </button>
          </div>
          <ol aria-label={`Posições de ${item.name}, semana a semana`} className="mt-6 flex flex-wrap gap-3">
            {cells.map((cell) => {
              const out = cell.position === null;
              const range =
                cell.lastWeekIndex > cell.weekIndex ? `#${cell.weekIndex + 1}–${cell.lastWeekIndex + 1}` : `#${cell.weekIndex + 1}`;
              const week = weeks[cell.weekIndex];
              const when = out
                ? `${cell.outWeeks === 1 ? "Semana" : "Semanas"} ${range}`
                : `Semana ${range}${week ? ` (${formatShortDay(week.start)})` : ""}`;
              const what = out
                ? cell.outWeeks === 1
                  ? "fora do chart"
                  : `fora do chart por ${cell.outWeeks} semanas`
                : `${cell.position}º${cell.isPeak ? ", pico" : ""}`;
              return (
                <li key={cell.weekIndex} className="flex flex-col items-center gap-1.5">
                  <span
                    title={`${when}: ${what}`}
                    className={cn(
                      "inline-flex size-12 items-center justify-center rounded-[4px] font-display font-extrabold sm:size-14",
                      out ? "text-[1.125rem] sm:text-[1.25rem]" : "text-[1.5rem] sm:text-[1.75rem]",
                      CELL_STYLE[cell.kind],
                      cell.kind === "current" && cell.isPeak && "ring-2 ring-fg ring-offset-2 ring-offset-bg",
                    )}
                  >
                    <span aria-hidden>{out ? (cell.outWeeks === 1 ? "–" : `${cell.outWeeks}x`) : cell.position}</span>
                    <span className="sr-only">
                      {when}: {what}
                    </span>
                  </span>
                  <span aria-hidden className="font-mono text-[10px] text-fg-muted">
                    {range}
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
