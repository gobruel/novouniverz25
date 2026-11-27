/**
 * Calendário de semanas do chart (regras › Semana: sexta 00h a quinta 23h59).
 * Cada linha do calendário é uma semana do chart, começando na sexta.
 * Datas sem hora, "AAAA-MM-DD". Funções puras.
 */
const DAY_MS = 86_400_000;
const FRIDAY = 5;

function parse(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
function format(d: Date) {
  return d.toISOString().slice(0, 10);
}
export function addDays(day: string, days: number) {
  return format(new Date(parse(day).getTime() + days * DAY_MS));
}

/** Sexta-feira que abre a semana do chart que contém o dia. */
export function weekStartFor(day: string): string {
  const weekday = parse(day).getUTCDay();
  return addDays(day, -((weekday - FRIDAY + 7) % 7));
}

export interface CalendarWeekRow {
  /** Sexta que abre a semana. */
  start: string;
  /** Os 7 dias, de sexta a quinta. */
  days: { day: string; inMonth: boolean }[];
}

/** Semanas (sexta a quinta) que tocam o mês. month: 1 a 12. */
export function monthWeekRows(year: number, month: number): CalendarWeekRow[] {
  const first = `${year}-${String(month).padStart(2, "0")}-01`;
  const last = format(new Date(Date.UTC(year, month, 0)));
  const rows: CalendarWeekRow[] = [];
  for (let start = weekStartFor(first); start <= last; start = addDays(start, 7)) {
    rows.push({
      start,
      days: Array.from({ length: 7 }, (_, i) => {
        const day = addDays(start, i);
        return { day, inMonth: day.slice(0, 7) === first.slice(0, 7) };
      }),
    });
  }
  return rows;
}

/** Ano e mês (1 a 12) de um dia. */
export function monthOf(day: string): { year: number; month: number } {
  return { year: Number(day.slice(0, 4)), month: Number(day.slice(5, 7)) };
}

export function shiftMonth(ym: { year: number; month: number }, delta: number) {
  const index = ym.year * 12 + (ym.month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function compareMonth(a: { year: number; month: number }, b: { year: number; month: number }) {
  return a.year * 12 + a.month - (b.year * 12 + b.month);
}
