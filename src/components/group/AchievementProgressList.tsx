import { Tag } from "@/components/ui/Tag";
import { GROUP_PROGRESS_PREVIEW } from "@/data/achievements-preview";
import { formatNumber } from "@/lib/format";

/**
 * Progresso e desbloqueios (teste do redesign): carimbo apagado, nome, descrição e
 * barra até o próximo marco. Dados de exemplo, marcados como prévia.
 */
export function AchievementProgressList() {
  return (
    <section aria-labelledby="progresso-titulo" className="sm:col-span-2 lg:col-span-3">
      <div className="flex flex-wrap items-center gap-3">
        <h3 id="progresso-titulo" className="text-body1 font-extrabold">
          Progresso e desbloqueios
        </h3>
        <Tag tone="neutral">Prévia com dados de exemplo</Tag>
      </div>
      <ul className="mt-4 flex flex-col gap-3">
        {GROUP_PROGRESS_PREVIEW.map((p) => {
          const pct = Math.min(100, Math.round((p.current / p.goal) * 100));
          return (
            <li key={p.id} className="grid grid-cols-[2.75rem_1fr] items-center gap-4 rounded-2xl bg-surface px-4 py-3.5 sm:grid-cols-[2.75rem_1fr_9rem]">
              <span
                aria-hidden
                className="inline-flex size-11 -rotate-6 items-center justify-center rounded-full border-2 border-dashed border-fg-muted/60 font-display text-label2 font-extrabold text-fg-muted italic"
              >
                {p.mark}
              </span>
              <div className="min-w-0">
                <p className="text-body3 font-extrabold">{p.title}</p>
                <p className="text-label2 text-fg/90">{p.description}</p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <div
                  role="progressbar"
                  aria-label={`Progresso: ${p.title}`}
                  aria-valuemin={0}
                  aria-valuemax={p.goal}
                  aria-valuenow={p.current}
                  className="h-2 overflow-hidden rounded-full bg-white/15"
                >
                  <span className="block h-full rounded-full bg-secondary-500" style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-1 text-right font-mono text-xs text-fg-muted">
                  {formatNumber(p.current)} de {formatNumber(p.goal)}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
