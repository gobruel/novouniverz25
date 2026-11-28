"use client";

import { currentWeekEnd, timeUntil } from "@/domain/week-closing";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/cn";

const two = (n: number) => String(n).padStart(2, "0");

/**
 * "Próximo chart" (grupo.jpeg, "Próxima Atualização"): quanto falta para a semana
 * fechar, sexta 00h de Brasília (regras › Semana). O chart sai depois da
 * sincronização de todos, por isso o rótulo fala da semana, não do minuto exato.
 */
export function NextChartCountdown({ className, compact = false }: { className?: string; compact?: boolean }) {
  const now = useNow(1000);
  if (!now) return <span className={cn("font-mono text-label1 text-fg-subtle", className)}>--:--:--</span>;
  const t = timeUntil(currentWeekEnd(now), now);
  const spoken = `${t.days} ${t.days === 1 ? "dia" : "dias"}, ${t.hours} h e ${t.minutes} min`;
  const text = t.days > 0 ? `${t.days}d ${two(t.hours)}:${two(t.minutes)}${compact ? "" : `:${two(t.seconds)}`}` : `${two(t.hours)}:${two(t.minutes)}:${two(t.seconds)}`;
  return (
    <span
      title="A semana fecha sexta 00h (Brasília). O chart sai quando a sincronização de todos terminar."
      className={cn("inline-flex h-7 items-center rounded-full bg-primary-500 px-2.5 font-mono text-label1 font-semibold text-fg tabular-nums", className)}
    >
      <span aria-hidden>{text}</span>
      <span className="sr-only">A semana fecha em {spoken}</span>
    </span>
  );
}
