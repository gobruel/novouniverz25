"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, compareMonth, monthCalendar, monthOf, shiftMonth } from "@/domain/week-calendar";
import type { Week } from "@/domain/types";
import { cn } from "@/lib/cn";
import { formatDayShort } from "@/lib/format";

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const monthName = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

/**
 * Histórico em calendário comum (domingo a sábado). Clicar num dia abre a semana
 * do chart que o contém; os 7 dias dela (sexta a quinta) ficam destacados, mesmo
 * atravessando duas linhas. Responde "em que semana estávamos no dia X?".
 * Só as semanas fechadas podem ser escolhidas.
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
  const rows = monthCalendar(view.year, view.month);
  const latest = weeks.length - 1;
  const [hovered, setHovered] = useState<number | null>(null);
  const shown = hovered ?? selectedIndex;
  const shownStart = startOf(weeks[shown]);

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

      <div aria-hidden className="mt-4 grid grid-cols-7 text-center font-mono text-[10px] text-fg-muted uppercase">
        {WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div className="mt-1 flex flex-col gap-1" onMouseLeave={() => setHovered(null)}>
        {rows.map((row) => (
          <div key={row[0].day} className="grid grid-cols-7">
            {row.map(({ day, inMonth, chartWeekStart }, col) => {
              const index = indexByStart.get(chartWeekStart);
              const available = index !== undefined;
              const selected = index === selectedIndex;
              const hover = !selected && index !== undefined && index === hovered;
              const weekday = col; // 0 = domingo
              // Pontas do trecho destacado em cada linha: sexta ou domingo abre, quinta ou sábado fecha.
              const opens = weekday === 5 || col === 0;
              const closes = weekday === 4 || col === 6;
              const cell = cn(
                "py-1.5 font-mono text-label2 tabular-nums",
                !inMonth && "opacity-40",
                selected && "bg-secondary-500 font-bold text-neutral-950",
                hover && "bg-primary-950 text-fg",
                (selected || hover) && opens && "rounded-l-lg",
                (selected || hover) && closes && "rounded-r-lg",
              );
              if (!available) {
                return (
                  <span key={day} className={cn(cell, "text-fg-muted/40")}>
                    {Number(day.slice(8))}
                  </span>
                );
              }
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`${formatDayShort(day)}: semana #${index + 1}${index === latest ? " (atual)" : ""}, de ${formatDayShort(chartWeekStart)} a ${formatDayShort(addDays(chartWeekStart, 6))}`}
                  onClick={() => onSelect(weeks[index].id)}
                  onMouseEnter={() => setHovered(index)}
                  onFocus={() => setHovered(index)}
                  onBlur={() => setHovered(null)}
                  className={cn(cell, !selected && !hover && "hover:bg-primary-950")}
                >
                  {Number(day.slice(8))}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p aria-live="polite" className="mt-3 text-label2">
        <span className="font-bold">Semana #{shown + 1}</span>{" "}
        <span className="text-fg-muted">
          · {formatDayShort(shownStart)} a {formatDayShort(addDays(shownStart, 6))}
        </span>
      </p>
      <p className="mt-1 text-label2 text-fg-muted">A semana do chart vai de sexta a quinta. Os dias sem chart fechado ficam apagados.</p>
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
