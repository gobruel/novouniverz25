import { X } from "lucide-react";
import type { ChartRow } from "@/data/group-chart";
import { chartRunCells, chartRunMoves, debutOf, topThresholds, weeksInTop, type RunMove } from "@/domain/chart-view";
import type { Week } from "@/domain/types";
import { cn } from "@/lib/cn";
import { formatShortDay } from "@/lib/format";

/**
 * Chart Run em quadrados, no formato das tabelas de chart (Billboard, UK Charts): cada
 * quadrado é uma semana, com a posição e a cor do movimento daquela semana; #1 em ouro;
 * a semana exibida com anel; o número da semana embaixo. Teste do redesign (29/11/2026).
 */
const MOVE_STYLE: Record<RunMove, string> = {
  debut: "bg-move-new-soft/15 text-move-new-soft ring-1 ring-inset ring-move-new-soft/40",
  up: "bg-move-up-soft/15 text-move-up-soft ring-1 ring-inset ring-move-up-soft/40",
  down: "bg-move-down-soft/15 text-move-down-soft ring-1 ring-inset ring-move-down-soft/40",
  same: "bg-white/10 text-fg ring-1 ring-inset ring-white/20",
  "re-entry": "bg-move-re-soft/15 text-move-re-soft ring-1 ring-inset ring-move-re-soft/40",
  out: "border border-dashed border-fg-muted/50 text-fg-muted",
};
const NUMBER_ONE = "bg-move-new text-neutral-950";

const LEGEND: { cls: string; label: string }[] = [
  { cls: NUMBER_ONE, label: "#1" },
  { cls: MOVE_STYLE.up, label: "Subiu" },
  { cls: MOVE_STYLE.down, label: "Caiu" },
  { cls: MOVE_STYLE.same, label: "Manteve" },
  { cls: MOVE_STYLE.debut, label: "Estreia" },
  { cls: MOVE_STYLE["re-entry"], label: "Voltou" },
  { cls: MOVE_STYLE.out, label: "Fora" },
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
  const moves = chartRunMoves(cells);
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
              Chart Run
            </h4>
            <ul aria-label="Legenda do Chart Run" className="order-3 flex basis-full flex-wrap gap-x-3 gap-y-1 lg:order-2 lg:basis-auto">
              {LEGEND.map((l) => (
                <li key={l.label} className="inline-flex items-center gap-1.5 text-xs text-fg/90">
                  <span aria-hidden className={cn("inline-block size-3 rounded-[3px]", l.cls)} />
                  {l.label}
                </li>
              ))}
              <li className="inline-flex items-center gap-1.5 text-xs text-fg/90">
                <span aria-hidden className="inline-block size-3 rounded-[3px] ring-2 ring-fg" />
                Esta semana
              </li>
            </ul>
            <button
              type="button"
              onClick={onClose}
              className="order-2 -my-1 ml-auto inline-flex items-center gap-2 rounded-full px-2 py-1 text-label2 tracking-wide uppercase text-fg/90 hover:text-fg lg:order-3"
            >
              Fechar <X aria-hidden size={14} />
            </button>
          </div>
          <ol aria-label={`Posições de ${item.name}, semana a semana`} className="mt-5 flex flex-wrap gap-x-2 gap-y-3">
            {cells.map((cell, i) => {
              const move = moves[i];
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
                <li key={cell.weekIndex} className="flex flex-col items-center gap-1">
                  <span
                    title={`${when}: ${what}`}
                    className={cn(
                      "relative inline-flex size-10 items-center justify-center rounded-md font-mono font-bold tabular-nums sm:size-11",
                      out ? "text-label1" : "text-body2 sm:text-[1.125rem]",
                      cell.position === 1 ? NUMBER_ONE : MOVE_STYLE[move],
                      cell.kind === "current" && "outline-2 outline-offset-2 outline-fg",
                    )}
                  >
                    <span aria-hidden>{out ? (cell.outWeeks === 1 ? "–" : `${cell.outWeeks}x`) : cell.position}</span>
                    {!out && cell.position === entry.peak && cell.position !== 1 ? (
                      <span aria-hidden className="absolute -top-1 -right-1 size-2 rounded-full bg-fg ring-2 ring-surface" title="Pico" />
                    ) : null}
                    <span className="sr-only">
                      {when}: {what}
                    </span>
                  </span>
                  <span aria-hidden className="font-mono text-xs text-fg-muted">
                    {cell.lastWeekIndex > cell.weekIndex ? `${cell.weekIndex + 1}–${cell.lastWeekIndex + 1}` : cell.weekIndex + 1}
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
