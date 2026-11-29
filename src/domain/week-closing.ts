/**
 * Fechamento da semana (regras › Last.fm › Sincronização). Funções puras.
 * - Toda sexta 00h (Brasília) abre o fechamento da semana que acabou.
 * - O chart de um grupo fecha quando todos os membros que contam têm o
 *   ranking da semana (ou não têm Last.fm: contam sem dados).
 * - Passadas 48 h do fim da semana, quem ainda não tem ranking fecha sem dados (0 pontos).
 */
import { SYNC } from "./constants";
import { addDays } from "./week-calendar";
import { weekStartOfInstant } from "./weekly-ranking";

/** Sexta da semana que acabou mais recentemente (a que a rotina abre). */
export function weekToOpen(now: Date): string {
  return addDays(weekStartOfInstant(now), -7);
}

/** Fim da semana: a próxima sexta 00h de Brasília (UTC-3). */
export function weekEnd(friday: string): Date {
  return new Date(`${addDays(friday, 7)}T00:00:00-03:00`);
}

/** Passou o prazo (48 h depois do fim da semana)? */
export function isPastDeadline(friday: string, now: Date): boolean {
  return now.getTime() >= weekEnd(friday).getTime() + SYNC.unavailableAfterHours * 3_600_000;
}

export type RankingState = "ok" | "empty" | "failed";

/**
 * O chart do grupo pode fechar? Cada membro que conta precisa ter o ranking
 * da semana (qualquer estado) ou não ter o Last.fm conectado (conta sem dados).
 */
export function readyToClose(countingUserIds: string[], rankings: Map<string, RankingState>, connected: Set<string>): boolean {
  return countingUserIds.every((id) => rankings.has(id) || !connected.has(id));
}

/** Conectados que ainda não têm o ranking da semana (quem a rotina espera). */
export function stillWaiting(connected: Iterable<string>, rankings: Map<string, RankingState>): string[] {
  return [...connected].filter((id) => !rankings.has(id));
}

/** Quando a semana em curso fecha: a próxima sexta 00h de Brasília depois de `now` (a "Próxima atualização"). */
export function currentWeekEnd(now: Date): Date {
  return weekEnd(weekStartOfInstant(now));
}

/** Tempo que falta até `end`, em dias, horas, minutos e segundos (nunca negativo). */
export function timeUntil(end: Date, now: Date): { days: number; hours: number; minutes: number; seconds: number } {
  const total = Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}
