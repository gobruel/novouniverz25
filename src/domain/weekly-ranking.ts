/**
 * Semana e ranking individual (regras › Semana, Cálculo do ranking, Armazenamento).
 * Funções puras.
 *
 * - Semana: sexta 00h a quinta 23h59, horário de Brasília.
 * - O ranking individual guarda até 25 posições por categoria; o resto não existe.
 * - Pontos: o 1º individual vale 25, o 2º vale 24 … o 25º vale 1.
 */
import { LIMITS } from "./constants";
import { localDay } from "./group-rules";
import { compareItemsByName, type ItemNames } from "./item-identity";
import type { UserRankingEntry } from "./types";
import { weekStartFor } from "./week-calendar";

/** Sexta-feira ("AAAA-MM-DD") que abre a semana do chart em que o instante cai, em Brasília. */
export function weekStartOfInstant(instant: Date): string {
  return weekStartFor(localDay(instant));
}

export interface Play {
  itemId: string;
  playedAt: Date;
}

/**
 * Agrupa reproduções por semana e soma os plays de cada item.
 * Só serve para montar o ranking: as reproduções em si não são guardadas.
 */
export function groupPlaysByWeek(plays: Play[]): Map<string, Map<string, number>> {
  const weeks = new Map<string, Map<string, number>>();
  for (const play of plays) {
    const week = weekStartOfInstant(play.playedAt);
    const counts = weeks.get(week) ?? new Map<string, number>();
    counts.set(play.itemId, (counts.get(play.itemId) ?? 0) + 1);
    weeks.set(week, counts);
  }
  return weeks;
}

/**
 * Posições individuais: mais plays primeiro, até 25 posições.
 * Plays iguais usam o mesmo desempate do grupo: nome normalizado, artista
 * normalizado e ID interno (decidido em 27/11/2026).
 */
export function buildIndividualRanking(
  counts: Iterable<readonly [itemId: string, plays: number]>,
  names: ItemNames,
): UserRankingEntry[] {
  const byName = compareItemsByName(names);
  return [...counts]
    .filter(([, plays]) => plays > 0)
    .map(([itemId, plays]) => ({ itemId, plays }))
    .sort((a, b) => b.plays - a.plays || byName(a.itemId, b.itemId))
    .slice(0, LIMITS.individualRankingSize)
    .map(({ itemId, plays }, i) => ({ itemId, plays, position: i + 1 }));
}

/** Só conta o que está no top 25 individual. */
export function topIndividual(entries: UserRankingEntry[]): UserRankingEntry[] {
  return entries.filter((e) => e.position >= 1 && e.position <= LIMITS.individualRankingSize);
}

/** 25 pontos para o 1º, 1 ponto para o 25º, 0 fora do top 25. */
export function pointsForPosition(position: number): number {
  const size = LIMITS.individualRankingSize;
  return position >= 1 && position <= size ? size + 1 - position : 0;
}
