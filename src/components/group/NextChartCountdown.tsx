"use client";

import { currentWeekEnd, timeUntil } from "@/domain/week-closing";
import { useNow } from "@/lib/use-now";

const two = (n: number) => String(n).padStart(2, "0");

/**
 * "Próxima atualização" (grupo.jpeg): quanto falta para a semana fechar, sexta 00h
 * de Brasília (regras › Semana). O chart sai depois da sincronização de todos.
 * Pílula roxa com os números em mono, como no Figma.
 */
export function NextChartCountdown() {
  const now = useNow(1000);
  const t = now ? timeUntil(currentWeekEnd(now), now) : null;
  const text = t ? `${t.days > 0 ? `${t.days}d ` : ""}${two(t.hours)}:${two(t.minutes)}:${two(t.seconds)}` : "--:--:--";
  return (
    <span
      title="A semana fecha sexta 00h (Brasília). O chart sai quando a sincronização de todos terminar."
      className="inline-flex h-7 items-center rounded-full bg-primary-500 px-3 font-mono text-label1 font-bold whitespace-nowrap text-neutral-50 tabular-nums"
    >
      <span aria-hidden>{text}</span>
      {t ? (
        <span className="sr-only">
          A semana fecha em {t.days} {t.days === 1 ? "dia" : "dias"}, {t.hours} h e {t.minutes} min
        </span>
      ) : null}
    </span>
  );
}
