"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { compareMonth, monthOf, monthWeekRows, shiftMonth } from "@/domain/week-calendar";
import type { Week } from "@/domain/types";
import { cn } from "@/lib/cn";
import { formatDayShort } from "@/lib/format";

const WEEKDAYS = ["Sex", "Sáb", "Dom", "Seg", "Ter", "Qua", "Qui"];

const monthName = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

/**
 * Histórico em calendário: cada linha é uma semana do chart (sexta a quinta),
 * com o número dela à esquerda. Responde "em que semana estávamos no dia X?".
 * Só as semanas fechadas do grupo podem ser escolhidas.
 */
export function WeekCalendar({
  weeks,
  selectedIndex,
  onSelect,
}: {
  weeks: Week[];
  selectedIndex: number;
  onSelect: (weekId: string) => void;
}) {
  const startOf = (w: Week) => w.start.slice(0, 10);
  const indexByStart = new Map(weeks.map((w, i) => [startOf(w), i]));
  const firstMonth = monthOf(startOf(weeks[0]));
  const lastMonth = monthOf(startOf(weeks[weeks.length - 1]));
  const [view, setView] = useState(() => monthOf(startOf(weeks[selectedIndex])));
  const rows = monthWeekRows(view.year, view.month);
  const latest = weeks.length - 1;

  return (
    <div className="w-[min(20rem,calc(100vw-5.5rem))]">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label="Mês anterior"
          disabled={compareMonth(view, firstMonth) <= 0}
          onClick={() => setView((v) => shiftMonth(v, -1))}
          className="inline-flex size-8 items-center justify-center rounded-full border border-fg-muted/50 hover:border-secondary-500 hover:text-secondary-500 disabled:opacity-30 disabled:hover:border-fg-muted/50 disabled:hover:text-fg"
        >
          <ChevronLeft aria-hidden size={16} />
        </button>
        <p aria-live="polite" className="font-display text-body1 font-extrabold first-letter:uppercase">
          {monthName.format(new Date(Date.UTC(view.year, view.month - 1, 15)))}
        </p>
        <button
          type="button"
          aria-label="Próximo mês"
          disabled={compareMonth(view, lastMonth) >= 0}
          onClick={() => setView((v) => shiftMonth(v, 1))}
          className="inline-flex size-8 items-center justify-center rounded-full border border-fg-muted/50 hover:border-secondary-500 hover:text-secondary-500 disabled:opacity-30 disabled:hover:border-fg-muted/50 disabled:hover:text-fg"
        >
          <ChevronRight aria-hidden size={16} />
        </button>
      </div>

      <div aria-hidden className="mt-4 grid grid-cols-[2.5rem_repeat(7,1fr)] text-center font-mono text-[10px] text-fg-muted uppercase">
        <span />
        {WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <ul className="mt-1 flex flex-col gap-1">
        {rows.map((row) => {
          const index = indexByStart.get(row.start);
          const available = index !== undefined;
          const selected = index === selectedIndex;
          const content = (
            <>
              <span className={cn("font-mono text-[11px] font-bold", selected ? "text-neutral-950" : available ? "text-primary-200" : "text-transparent")}>
                {available ? `#${index + 1}` : "·"}
              </span>
              {row.days.map(({ day, inMonth }) => (
                <span
                  key={day}
                  className={cn(
                    "py-1.5 font-mono text-label2 tabular-nums",
                    !inMonth && "opacity-40",
                    !available && "text-fg-muted/50",
                  )}
                >
                  {Number(day.slice(8))}
                </span>
              ))}
            </>
          );
          return (
            <li key={row.start}>
              {available ? (
                <button
                  type="button"
                  aria-current={selected ? "true" : undefined}
                  aria-label={`Semana #${index + 1}${index === latest ? " (atual)" : ""}: ${formatDayShort(row.start)} a ${formatDayShort(row.days[6].day)}`}
                  onClick={() => onSelect(weeks[index].id)}
                  className={cn(
                    "grid w-full grid-cols-[2.5rem_repeat(7,1fr)] items-center rounded-lg text-center transition-colors",
                    selected ? "bg-secondary-500 text-neutral-950" : "hover:bg-primary-950 hover:ring-1 hover:ring-primary-500",
                  )}
                >
                  {content}
                </button>
              ) : (
                <div title="Semana sem chart fechado" className="grid grid-cols-[2.5rem_repeat(7,1fr)] items-center text-center">
                  {content}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-label2 text-fg-muted">Cada linha é uma semana do chart, de sexta a quinta.</p>
      {selectedIndex !== latest ? (
        <button
          type="button"
          onClick={() => onSelect(weeks[latest].id)}
          className="mt-2 text-label2 font-semibold text-secondary-500 underline-offset-2 hover:underline"
        >
          Ir para a semana atual (#{latest + 1})
        </button>
      ) : null}
    </div>
  );
}
