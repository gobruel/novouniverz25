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

/** Pico e semanas no chart do item até a semana anterior (desempate único, 09/12/2026). */
export type PriorChartStats = (itemId: string) => { peak: number; weeks: number } | undefined;

/** Pico e semanas de cada item a partir dos charts das semanas anteriores. */
export function priorStatsFrom(previousWeeks: Iterable<readonly { itemId: string; position: number }[]>): PriorChartStats {
  const stats = new Map<string, { peak: number; weeks: number }>();
  for (const entries of previousWeeks) {
    for (const e of entries) {
      const s = stats.get(e.itemId);
      if (s) {
        s.weeks += 1;
        s.peak = Math.min(s.peak, e.position);
      } else stats.set(e.itemId, { peak: e.position, weeks: 1 });
    }
  }
  return (itemId) => stats.get(itemId);
}

/** Desempate depois dos pontos/plays: melhor pico, mais semanas (estreias por último), nome. */
export function compareByPriorThenName(prior: PriorChartStats, names: ItemNames) {
  const byName = compareItemsByName(names);
  const peakOf = (id: string) => prior(id)?.peak ?? Number.POSITIVE_INFINITY;
  const weeksOf = (id: string) => prior(id)?.weeks ?? 0;
  return (a: string, b: string) => {
    const pa = peakOf(a);
    const pb = peakOf(b);
    return (pa === pb ? 0 : pa < pb ? -1 : 1) || weeksOf(b) - weeksOf(a) || byName(a, b);
  };
}

/**
 * Posições individuais: mais plays primeiro, até 25 posições.
 * Desempate único (09/12/2026): plays, pico e semanas da pessoa até a semana
 * anterior (no top 25 dela), e nome (normalizado, artista, ID interno).
 */
export function buildIndividualRanking(
  counts: Iterable<readonly [itemId: string, plays: number]>,
  names: ItemNames,
  prior: PriorChartStats = () => undefined,
): UserRankingEntry[] {
  const tie = compareByPriorThenName(prior, names);
  return [...counts]
    .filter(([, plays]) => plays > 0)
    .map(([itemId, plays]) => ({ itemId, plays }))
    .sort((a, b) => b.plays - a.plays || tie(a.itemId, b.itemId))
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
