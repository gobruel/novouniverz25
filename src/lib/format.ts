import { WEEK_TIMEZONE } from "@/domain/constants";

const dateTime = new Intl.DateTimeFormat("pt-BR", {
  timeZone: WEEK_TIMEZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const shortDay = new Intl.DateTimeFormat("pt-BR", { timeZone: WEEK_TIMEZONE, day: "2-digit", month: "short" });
const longDate = new Intl.DateTimeFormat("pt-BR", {
  timeZone: WEEK_TIMEZONE,
  day: "2-digit",
  month: "long",
  year: "numeric",
});

/** "26/11/2026, 14:03" no horário de Brasília. */
export function formatDateTime(iso: string) {
  return dateTime.format(new Date(iso));
}

/** "03 de jul." */
export function formatShortDay(iso: string) {
  return shortDay.format(new Date(iso));
}

const numericDay = new Intl.DateTimeFormat("pt-BR", {
  timeZone: WEEK_TIMEZONE,
  day: "2-digit",
  month: "2-digit",
  year: "2-digit",
});

/** "03/07/26" */
export function formatNumericDay(iso: string) {
  return numericDay.format(new Date(iso));
}

/** "07 de março de 2025" */
export function formatLongDate(iso: string) {
  return longDate.format(new Date(iso));
}

export function formatNumber(n: number) {
  return n.toLocaleString("pt-BR");
}

/** Datas sem hora ("AAAA-MM-DD"): lidas ao meio-dia de Brasília para não mudar de dia. */
function fromDay(day: string) {
  return new Date(`${day}T12:00:00-03:00`);
}

const weekdayLong = new Intl.DateTimeFormat("pt-BR", {
  timeZone: WEEK_TIMEZONE,
  weekday: "long",
  day: "2-digit",
  month: "long",
  year: "numeric",
});

/** "sexta-feira, 07 de março de 2025" */
export function formatDayWithWeekday(day: string) {
  return weekdayLong.format(fromDay(day));
}

/** "07 de março de 2025" */
export function formatDayLong(day: string) {
  return longDate.format(fromDay(day));
}

/** "07 de mar." */
export function formatDayShort(day: string) {
  return shortDay.format(fromDay(day));
}

/** "13 de nov. – 19 de nov." para uma semana (início e fim em ISO). */
export function formatWeekRange(startIso: string, endIso: string) {
  return `${formatShortDay(startIso)} – ${formatShortDay(endIso)}`;
}
