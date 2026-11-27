/**
 * Calendário de semanas do chart (regras › Semana: sexta 00h a quinta 23h59).
 * O calendário é comum (domingo a sábado); a semana do chart atravessa duas linhas.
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

/** Um dia do calendário e a semana do chart (sexta que a abre) a que ele pertence. */
export interface CalendarDay {
  day: string;
  inMonth: boolean;
  chartWeekStart: string;
}

/**
 * Calendário comum do mês, em linhas de domingo a sábado (decidido em 26/11/2026).
 * Cada dia aponta para a semana do chart que o contém, que vai de sexta a quinta
 * e por isso atravessa duas linhas. month: 1 a 12.
 */
export function monthCalendar(year: number, month: number): CalendarDay[][] {
  const first = `${year}-${String(month).padStart(2, "0")}-01`;
  const last = format(new Date(Date.UTC(year, month, 0)));
  const rows: CalendarDay[][] = [];
  for (let sunday = addDays(first, -parse(first).getUTCDay()); sunday <= last; sunday = addDays(sunday, 7)) {
    rows.push(
      Array.from({ length: 7 }, (_, i) => {
        const day = addDays(sunday, i);
        return { day, inMonth: day.slice(0, 7) === first.slice(0, 7), chartWeekStart: weekStartFor(day) };
      }),
    );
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

/**
 * Semana do chart a partir da sexta ("AAAA-MM-DD"). Brasília está em UTC-3
 * o ano todo desde 2019 (sem horário de verão).
 */
export function weekFromFriday(friday: string): { id: string; start: string; end: string } {
  return { id: `w-${friday}`, start: `${friday}T00:00:00-03:00`, end: `${addDays(friday, 6)}T23:59:59-03:00` };
}
