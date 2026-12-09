/**
 * Charts especiais do grupo (regras › Charts especiais, decidido em 29/11/2026).
 * - Tipos: Mensal, Meio do ano (1/1 a 30/6) e Fim de ano (1/1 a 31/12).
 * - A semana conta só no período em que fecha (a quinta-feira do fim da semana).
 * - Ordem: soma dos pontos dos charts semanais do período; desempate único (pontos, plays,
 *   pico, semanas, nome; regras › Cálculo do ranking, 09/12/2026).
 * - Sai só quando fecha a última semana do período (sem versão parcial).
 */
import { compareItemsByName, type ItemNames } from "./item-identity";
import type { ChartListener, GroupChartEntry, UserRankingEntry, Week } from "./types";

export type SpecialKind = "mensal" | "meio-do-ano" | "fim-de-ano";

export interface SpecialPeriod {
  /** "mensal-2026-11", "meio-do-ano-2026", "fim-de-ano-2026". */
  id: string;
  kind: SpecialKind;
  year: number;
  /** 1..12 no Mensal. */
  month?: number;
  /** Primeiro e último dia do período (AAAA-MM-DD). */
  from: string;
  to: string;
  /** Quinta-feira em que fecha a última semana do período: o dia em que o especial sai. */
  releaseDay: string;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Dia da quinta-feira que fecha a semana (data de Brasília). */
export function weekCloseDay(week: Week): string {
  return week.end.slice(0, 10);
}

/** Última quinta-feira até `day` (inclusive). */
export function lastThursdayOnOrBefore(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() - 4 + 7) % 7));
  return d.toISOString().slice(0, 10);
}

function lastDayOfMonth(year: number, month: number): string {
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
}

export function monthPeriod(year: number, month: number): SpecialPeriod {
  const to = lastDayOfMonth(year, month);
  return { id: `mensal-${year}-${pad(month)}`, kind: "mensal", year, month, from: `${year}-${pad(month)}-01`, to, releaseDay: lastThursdayOnOrBefore(to) };
}

export function midYearPeriod(year: number): SpecialPeriod {
  const to = `${year}-06-30`;
  return { id: `meio-do-ano-${year}`, kind: "meio-do-ano", year, from: `${year}-01-01`, to, releaseDay: lastThursdayOnOrBefore(to) };
}

export function yearEndPeriod(year: number): SpecialPeriod {
  const to = `${year}-12-31`;
  return { id: `fim-de-ano-${year}`, kind: "fim-de-ano", year, from: `${year}-01-01`, to, releaseDay: lastThursdayOnOrBefore(to) };
}

/** A semana entra no período se a quinta em que ela fecha cai dentro dele. */
export function weekInPeriod(week: Week, period: SpecialPeriod): boolean {
  const day = weekCloseDay(week);
  return day >= period.from && day <= period.to;
}

/** O especial sai quando a semana que fecha no `releaseDay` já fechou. */
export function isPeriodReleased(period: SpecialPeriod, closedWeeks: Week[]): boolean {
  return closedWeeks.some((w) => weekCloseDay(w) === period.releaseDay);
}

/**
 * Edições do grupo, da mais recente para a mais antiga: todo período que tem
 * ao menos uma semana do grupo (fechada ou não) ou que contém `today`.
 * Começa no período da primeira semana do grupo.
 */
export function specialPeriods(groupWeeks: Week[], firstDay: string, today: string): SpecialPeriod[] {
  const start = groupWeeks.length > 0 ? weekCloseDay(groupWeeks[0]) : firstDay;
  const [sy, sm] = start.split("-").map(Number);
  const [ty, tm] = today.split("-").map(Number);
  const out: SpecialPeriod[] = [];
  for (let y = sy; y <= ty; y++) {
    const lastMonth = y === ty ? tm : 12;
    for (let m = y === sy ? sm : 1; m <= lastMonth; m++) out.push(monthPeriod(y, m));
    // Meio do ano só quando o grupo já existia no 1º semestre daquele ano.
    if (y > sy || sm <= 6) out.push(midYearPeriod(y));
    out.push(yearEndPeriod(y));
  }
  return out.sort((a, b) => (a.releaseDay === b.releaseDay ? KIND_ORDER[a.kind] - KIND_ORDER[b.kind] : b.releaseDay.localeCompare(a.releaseDay)));
}

/** No mesmo dia de saída, o maior período vem primeiro. */
const KIND_ORDER: Record<SpecialKind, number> = { "fim-de-ano": 0, "meio-do-ano": 1, mensal: 2 };

export interface SpecialEntry {
  itemId: string;
  position: number;
  points: number;
  plays: number;
  /** Semanas do período em que o item esteve no chart semanal. */
  weeks: number;
  /** Melhor posição semanal no período. */
  peak: number;
  /** Plays por membro, somados no período, por plays decrescentes. */
  listeners: ChartListener[];
}

/**
 * Soma os charts semanais (só as entradas exibidas no chart de cada semana)
 * e ordena pelo desempate único: pontos, plays, pico, semanas e nome
 * (nome normalizado, artista, ID interno).
 */
export function aggregateSpecial(weeklyEntries: GroupChartEntry[][], names: ItemNames = () => undefined): SpecialEntry[] {
  const byName = compareItemsByName(names);
  const byItem = new Map<string, Omit<SpecialEntry, "position" | "listeners"> & { listeners: Map<string, number> }>();
  for (const entries of weeklyEntries) {
    for (const e of entries) {
      let acc = byItem.get(e.itemId);
      if (!acc) byItem.set(e.itemId, (acc = { itemId: e.itemId, points: 0, plays: 0, weeks: 0, peak: e.position, listeners: new Map() }));
      acc.points += e.points;
      acc.plays += e.plays;
      acc.weeks += 1;
      acc.peak = Math.min(acc.peak, e.position);
      for (const l of e.listeners) acc.listeners.set(l.userId, (acc.listeners.get(l.userId) ?? 0) + l.plays);
    }
  }
  return [...byItem.values()]
    .sort((a, b) => b.points - a.points || b.plays - a.plays || a.peak - b.peak || b.weeks - a.weeks || byName(a.itemId, b.itemId))
    .map((a, i) => ({
      ...a,
      points: Math.round(a.points * 100) / 100,
      position: i + 1,
      listeners: [...a.listeners].map(([userId, plays]) => ({ userId, plays })).sort((x, y) => y.plays - x.plays),
    }));
}

export interface PersonalSpecialEntry {
  itemId: string;
  position: number;
  plays: number;
  /** Semanas do período em que o item esteve no top 25 da pessoa. */
  weeks: number;
  /** Melhor posição semanal no período. */
  peak: number;
}

/**
 * Especial do perfil (regras › Charts especiais, decidido em 01/12/2026): o chart
 * pessoal não tem pontos, então soma os plays das semanas do período, só dos itens
 * que entraram no top 25 de cada semana. Desempate único sem pontos: plays, pico,
 * semanas e nome (regras › Cálculo do ranking, 09/12/2026).
 */
export function aggregatePersonalSpecial(weeklyEntries: UserRankingEntry[][], names: ItemNames = () => undefined): PersonalSpecialEntry[] {
  const byName = compareItemsByName(names);
  const byItem = new Map<string, Omit<PersonalSpecialEntry, "position">>();
  for (const entries of weeklyEntries) {
    for (const e of entries) {
      let acc = byItem.get(e.itemId);
      if (!acc) byItem.set(e.itemId, (acc = { itemId: e.itemId, plays: 0, weeks: 0, peak: e.position }));
      acc.plays += e.plays;
      acc.weeks += 1;
      acc.peak = Math.min(acc.peak, e.position);
    }
  }
  return [...byItem.values()]
    .sort((a, b) => b.plays - a.plays || a.peak - b.peak || b.weeks - a.weeks || byName(a.itemId, b.itemId))
    .map((a, i) => ({ ...a, position: i + 1 }));
}
