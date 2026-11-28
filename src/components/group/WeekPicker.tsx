"use client";

import { useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, ChevronDown } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { Popover } from "@/components/ui/Popover";
import { Tag } from "@/components/ui/Tag";
import type { Week } from "@/domain/types";
import { WeekCalendar } from "./WeekCalendar";
import { formatWeekRange } from "@/lib/format";

/**
 * "Semana #N" com setas e "Histórico" em calendário (grupo.jpeg). Só aparecem semanas
 * fechadas; a mais recente leva a etiqueta "Atual".
 */
export function WeekPicker({
  weeks,
  index,
  onSelect,
  titleAction,
}: {
  weeks: Week[];
  index: number;
  onSelect: (weekId: string) => void;
  /** Botão ao lado do título (ex.: "Mostrar resumo" no perfil). */
  titleAction?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const week = weeks[index];
  const isLatest = index === weeks.length - 1;

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="font-display text-[1.75rem] leading-tight font-extrabold sm:text-[2.25rem]">
          Semana <span className="text-primary-300">#{index + 1}</span>
        </h2>
        {isLatest ? <Tag className="py-0.5">Atual</Tag> : null}
        {titleAction}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2.5">
        <IconButton
          size="sm"
          label="Semana anterior"
          icon={<ArrowLeft size={16} />}
          disabled={index === 0}
          onClick={() => onSelect(weeks[index - 1].id)}
        />
        <span className="text-body3 text-fg-muted">{formatWeekRange(week.start, week.end)}</span>
        <IconButton
          size="sm"
          label="Próxima semana"
          icon={<ArrowRight size={16} />}
          disabled={isLatest}
          onClick={() => onSelect(weeks[index + 1].id)}
        />
        <Popover
          open={open}
          onOpenChange={setOpen}
          label="Histórico de semanas"
          align="start"
          width="w-auto"
          trigger={(props) => (
            <button
              type="button"
              {...props}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-surface-raised px-4 text-[0.8125rem] font-semibold text-fg ring-1 ring-border-strong ring-inset hover:bg-[#3a1a5c] aria-expanded:ring-primary-300"
            >
              Histórico <ChevronDown aria-hidden size={16} />
            </button>
          )}
        >
          {/* Monta só quando aberto: volta a abrir no mês da semana exibida. */}
          {open ? (
            <WeekCalendar
              weeks={weeks}
              selectedIndex={index}
              onSelect={(id) => {
                onSelect(id);
                setOpen(false);
              }}
            />
          ) : null}
        </Popover>
      </div>
    </div>
  );
}
