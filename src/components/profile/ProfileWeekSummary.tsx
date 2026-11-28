"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { TopItemCard } from "@/components/dashboard/TopItemCard";
import { CATEGORY_PARAM } from "@/components/group/group-url";
import type { ProfileSummary } from "@/data/personal-chart";
import type { Category } from "@/domain/types";
import { cn } from "@/lib/cn";
import { formatWeekRange } from "@/lib/format";

const CATEGORIES: Category[] = ["artist", "track", "album"];

/**
 * Resumo semanal do perfil (perfil de usuário.jpeg): Top 1 de cada categoria
 * na última semana fechada, com "Esconder resumo semanal". A seta de cada
 * card abre a categoria no chart pessoal. Escondido, some daqui e o botão vai
 * para o lado de "Semana #N" (`SummaryToggle`); a escolha fica lembrada.
 */
export function ProfileWeekSummary({ summary, open, onToggle }: { summary: ProfileSummary; open: boolean; onToggle: () => void }) {
  if (!summary.week || !open) return null;

  return (
    <section aria-labelledby="resumo-perfil" className="flex flex-col">
      <h2 id="resumo-perfil" className="sr-only">
        Resumo da semana #{summary.weekIndex + 1}, {formatWeekRange(summary.week.start, summary.week.end)}
      </h2>
      <div id="resumo-perfil-cards" className="mt-3 grid gap-8 sm:grid-cols-3 sm:gap-6">
        {CATEGORIES.map((c) => (
          <TopItemCard
            key={c}
            category={c}
            item={summary.top[c]}
            href={c === "artist" ? "/perfil" : `/perfil?categoria=${CATEGORY_PARAM[c]}`}
            linkLabel="no seu chart"
          />
        ))}
      </div>
      <SummaryToggle open onToggle={onToggle} className="mt-6 self-center" />
    </section>
  );
}

/** "Esconder/Mostrar resumo semanal". Fechado, fica compacto ao lado de "Semana #N". */
export function SummaryToggle({ open, onToggle, className }: { open: boolean; onToggle: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={open ? "resumo-perfil-cards" : undefined}
      onClick={onToggle}
      className={cn(
        "inline-flex shrink-0 items-center gap-2 rounded-full border border-fg-muted/50 font-medium hover:border-fg",
        open ? "px-6 py-2.5 text-label1" : "h-9 px-4 text-label2",
        className,
      )}
    >
      {open ? "Esconder resumo semanal" : "Mostrar resumo"}
      {open ? <ChevronUp aria-hidden size={16} /> : <ChevronDown aria-hidden size={14} />}
    </button>
  );
}
