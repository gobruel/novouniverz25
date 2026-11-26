import type { Week } from "@/domain/types";

/**
 * Semanas fechadas da fixture: sexta 00h a quinta 23h59 (Brasília).
 * A semana iniciada em 20/11/2026 ainda está aberta e não aparece.
 */
export const weeks: Week[] = [
  { id: "w-2026-10-16", start: "2026-10-16T00:00:00-03:00", end: "2026-10-22T23:59:59-03:00" },
  { id: "w-2026-10-23", start: "2026-10-23T00:00:00-03:00", end: "2026-10-29T23:59:59-03:00" },
  { id: "w-2026-10-30", start: "2026-10-30T00:00:00-03:00", end: "2026-11-05T23:59:59-03:00" },
  { id: "w-2026-11-06", start: "2026-11-06T00:00:00-03:00", end: "2026-11-12T23:59:59-03:00" },
  { id: "w-2026-11-13", start: "2026-11-13T00:00:00-03:00", end: "2026-11-19T23:59:59-03:00" },
];
