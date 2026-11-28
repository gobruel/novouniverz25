import { CoverImage } from "@/components/ui/CoverImage";
import { CATEGORY_LABEL } from "@/data/categories";
import type { PreviewTop } from "@/domain/privacy-rules";
import { weekFromFriday } from "@/domain/week-calendar";
import { formatNumber, formatWeekRange } from "@/lib/format";

/**
 * Prévia do perfil (quem não é amigo nem divide grupo, e visitantes): o #1 de
 * cada categoria da última semana fechada, só quando a pessoa ligou o interruptor
 * (regras › Social da Fase 3 › Privacidade do perfil).
 */
export function PreviewTopRow({ top, name }: { top: PreviewTop; name: string }) {
  const week = weekFromFriday(top.week);
  return (
    <section aria-labelledby="previa-top" className="mt-12">
      <h2 id="previa-top" className="text-body1 font-extrabold">
        O top 1 de {name}
      </h2>
      <p className="mt-1 font-mono text-label2 text-fg-muted">Semana de {formatWeekRange(week.start, week.end)}</p>
      <ul className="mt-5 grid gap-4 sm:grid-cols-3">
        {top.items.map((i) => (
          <li key={i.category} className="flex items-center gap-4 rounded-card border border-white/10 bg-white/[0.03] p-3">
            <CoverImage src={i.imageUrl} alt={i.name} category={i.category} className="size-16 shrink-0 rounded-md" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-wide text-fg-muted uppercase">#1 {CATEGORY_LABEL[i.category]}</p>
              <p title={i.name} className="truncate text-body3 font-extrabold">
                {i.name}
              </p>
              <p className="truncate text-label2 text-fg-muted">
                {i.artistName ? `${i.artistName} · ` : ""}
                {formatNumber(i.plays)} plays
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
