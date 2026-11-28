import { X } from "lucide-react";
import type { ChartRow } from "@/data/group-chart";
import { chartRunCells, debutOf, topThresholds, weeksInTop } from "@/domain/chart-view";
import type { Week } from "@/domain/types";
import { cn } from "@/lib/cn";
import { formatShortDay } from "@/lib/format";

/**
 * Chart Run em quadrados (redesign, 28/11/2026). Inspirado nas tabelas de "chart run"
 * dos fãs de charts: a cor diz a faixa da posição (quanto mais alto, mais forte), a
 * semana exibida tem anel, o pico tem um ponto e cada quadrado mostra a semana embaixo.
 */
type Tier = "one" | "top3" | "top10" | "rest" | "out";

function tierOf(position: number | null): Tier {
  if (position === null) return "out";
  if (position === 1) return "one";
  if (position <= 3) return "top3";
  if (position <= 10) return "top10";
  return "rest";
}

const TIER_STYLE: Record<Tier, string> = {
  one: "bg-move-new text-bg",
  top3: "bg-primary-300 text-bg",
  top10: "bg-primary-500 text-fg",
  rest: "bg-primary-500/40 text-fg",
  out: "border border-dashed border-border-strong text-fg-subtle",
};

function legendFor(chartSize: number): { tier: Tier; label: string }[] {
  return [
    { tier: "one", label: "#1" },
    { tier: "top3", label: "Top 3" },
    { tier: "top10", label: "Top 10" },
    ...(chartSize > 10 ? [{ tier: "rest" as Tier, label: `Top ${chartSize}` }] : []),
    { tier: "out", label: "Fora" },
  ];
}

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
            <h4 id={`${id}-run`} className="text-caption text-fg-muted">
              Chart Run
            </h4>
            <ul aria-label="Legenda do Chart Run" className="order-3 flex basis-full flex-wrap gap-x-3.5 gap-y-1.5 lg:order-2 lg:basis-auto">
              {legendFor(chartSize).map((l) => (
                <li key={l.tier} className="inline-flex items-center gap-1.5 text-label2 text-fg-muted">
                  <span aria-hidden className={cn("inline-block size-3 rounded-[3px]", TIER_STYLE[l.tier])} />
                  {l.label}
                </li>
              ))}
              <li className="inline-flex items-center gap-1.5 text-label2 text-fg-muted">
                <span aria-hidden className="inline-block size-3 rounded-[3px] ring-2 ring-fg ring-offset-1 ring-offset-surface" />
                Esta semana
              </li>
              <li className="inline-flex items-center gap-1.5 text-label2 text-fg-muted">
                <span aria-hidden className="inline-block size-1.5 rounded-full bg-fg" />
                Pico
              </li>
            </ul>
            <button
              type="button"
              onClick={onClose}
              className="order-2 -my-1 ml-auto inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-label2 font-semibold text-fg-muted hover:text-fg lg:order-3"
            >
              Fechar <X aria-hidden size={14} />
            </button>
          </div>
          <ol aria-label={`Posições de ${item.name}, semana a semana`} className="mt-5 flex flex-wrap gap-x-2 gap-y-3">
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
                      "relative inline-flex size-10 items-center justify-center rounded-md font-mono font-semibold tabular-nums sm:size-11",
                      out ? "text-label1" : "text-base sm:text-[1.0625rem]",
                      TIER_STYLE[tierOf(cell.position)],
                      cell.kind === "current" || (cell.kind === "peak-one" && cell.lastWeekIndex === weekIndex)
                        ? "ring-2 ring-fg ring-offset-2 ring-offset-surface"
                        : null,
                    )}
                  >
                    <span aria-hidden>{out ? (cell.outWeeks === 1 ? "–" : `${cell.outWeeks}x`) : cell.position}</span>
                    {!out && cell.position === entry.peak ? (
                      <span aria-hidden className={cn("absolute top-1 right-1 size-1.5 rounded-full", cell.position <= 3 ? "bg-bg" : "bg-fg")} />
                    ) : null}
                    <span className="sr-only">
                      {when}: {what}
                    </span>
                  </span>
                  <span aria-hidden className="font-mono text-xs text-fg-subtle">
                    {cell.lastWeekIndex > cell.weekIndex ? `${cell.weekIndex + 1}–${cell.lastWeekIndex + 1}` : `#${cell.weekIndex + 1}`}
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
