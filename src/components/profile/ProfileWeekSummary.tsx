"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { TopItemCard } from "@/components/dashboard/TopItemCard";
import { CATEGORY_PARAM } from "@/components/group/group-url";
import type { ProfileSummary } from "@/data/personal-chart";
import type { Category } from "@/domain/types";
import { formatWeekRange } from "@/lib/format";

const CATEGORIES: Category[] = ["artist", "track", "album"];

/**
 * Resumo semanal do perfil (perfil de usuário.jpeg): Top 1 de cada categoria
 * na última semana fechada, com "Esconder resumo semanal". A seta de cada
 * card abre a categoria no chart pessoal.
 */
export function ProfileWeekSummary({ summary }: { summary: ProfileSummary }) {
  const [open, setOpen] = useState(true);
  if (!summary.week) return null;

  return (
    <section aria-labelledby="resumo-perfil" className="flex flex-col">
      <h2 id="resumo-perfil" className="sr-only">
        Resumo da semana #{summary.weekIndex + 1}, {formatWeekRange(summary.week.start, summary.week.end)}
      </h2>
      {open ? (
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
      ) : null}
      <button
        type="button"
        aria-expanded={open}
        aria-controls="resumo-perfil-cards"
        onClick={() => setOpen((v) => !v)}
        className="mt-6 inline-flex items-center gap-2 self-center rounded-full border border-fg-muted/50 px-6 py-2.5 text-label1 font-medium hover:border-fg"
      >
        {open ? "Esconder resumo semanal" : "Mostrar resumo semanal"}
        {open ? <ChevronUp aria-hidden size={16} /> : <ChevronDown aria-hidden size={16} />}
      </button>
    </section>
  );
}
