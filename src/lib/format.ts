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

/** "07 de março de 2025" */
export function formatLongDate(iso: string) {
  return longDate.format(new Date(iso));
}

export function formatNumber(n: number) {
  return n.toLocaleString("pt-BR");
}
