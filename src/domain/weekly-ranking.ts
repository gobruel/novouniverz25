/**
 * Semana e ranking individual (regras › Semana, Cálculo do ranking, Armazenamento).
 * Funções puras.
 *
 * - Semana: sexta 00h a quinta 23h59, horário de Brasília.
 * - O ranking individual guarda até 25 posições por categoria; o resto não existe.
 * - Pontos: o 1º individual vale 25, o 2º vale 24 … o 25º vale 1; empatados
 *   dividem a posição e recebem a média dos pontos das posições que ocupam.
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

/** Plays de um item na semana e o instante em que chegou a esse número (o último play). */
export interface PlayCount {
  plays: number;
  reachedAt?: Date;
}

/**
 * Agrupa reproduções por semana e soma os plays de cada item, guardando
 * quando cada item chegou ao total (usado no corte do 25º).
 * Só serve para montar o ranking: as reproduções em si não são guardadas.
 */
export function groupPlaysByWeek(plays: Play[]): Map<string, Map<string, PlayCount>> {
  const weeks = new Map<string, Map<string, PlayCount>>();
  for (const play of plays) {
    const week = weekStartOfInstant(play.playedAt);
    const counts = weeks.get(week) ?? new Map<string, PlayCount>();
    const prev = counts.get(play.itemId);
    const reachedAt = prev?.reachedAt && prev.reachedAt > play.playedAt ? prev.reachedAt : play.playedAt;
    counts.set(play.itemId, { plays: (prev?.plays ?? 0) + 1, reachedAt });
    weeks.set(week, counts);
  }
  return weeks;
}

/** [ID do item, plays] ou [ID do item, { plays, reachedAt }]. */
export type CountInput = readonly [itemId: string, count: number | PlayCount];

/**
 * Ranking individual (regras › Cálculo do ranking › Empate no ranking individual, 27/11/2026).
 * - Mais plays primeiro. Plays iguais dividem a posição (1º, 2º, 3º, 3º, 3º, 6º).
 * - Até 25 itens. Se o empate passa da 25ª posição, entram os que chegaram
 *   primeiro àquele número de plays; sem horário (como na fixture) ou com o
 *   mesmo horário, vale o desempate do grupo: nome normalizado, artista
 *   normalizado e ID interno.
 * - A mesma ordem vale dentro de cada empate, só para a lista ser estável.
 */
export function buildIndividualRanking(counts: Iterable<CountInput>, names: ItemNames): UserRankingEntry[] {
  const byName = compareItemsByName(names);
  const rows = [...counts]
    .map(([itemId, c]) => (typeof c === "number" ? { itemId, plays: c, reachedAt: undefined as Date | undefined } : { itemId, ...c }))
    .filter((r) => r.plays > 0);
  rows.sort(
    (a, b) =>
      b.plays - a.plays ||
      (a.reachedAt && b.reachedAt ? a.reachedAt.getTime() - b.reachedAt.getTime() : 0) ||
      byName(a.itemId, b.itemId),
  );
  const kept = rows.slice(0, LIMITS.individualRankingSize);
  let position = 0;
  return kept.map((r, i) => {
    if (i === 0 || kept[i - 1].plays !== r.plays) position = i + 1;
    return { itemId: r.itemId, plays: r.plays, position };
  });
}

/** Só conta o que está no top 25 individual. */
export function topIndividual(entries: UserRankingEntry[]): UserRankingEntry[] {
  return entries.filter((e) => e.position >= 1 && e.position <= LIMITS.individualRankingSize);
}

/** Pontos de uma posição sem empate: 25 para o 1º, 1 para o 25º, 0 fora do top 25. */
export function pointsForPosition(position: number): number {
  const size = LIMITS.individualRankingSize;
  return position >= 1 && position <= size ? size + 1 - position : 0;
}

/**
 * Pontos de cada item de um ranking individual. Itens na mesma posição recebem
 * a média dos pontos das posições que ocupam, só até a 25ª (três itens em 3º
 * ocupam 3, 4 e 5: (23 + 22 + 21) ÷ 3 = 22). Num top 25 cheio a soma é sempre 325.
 * A média de posições seguidas sempre termina em ,0 ou ,5.
 */
export function individualPoints(entries: UserRankingEntry[]): Map<string, number> {
  const top = topIndividual(entries);
  const tiedCount = new Map<number, number>();
  for (const e of top) tiedCount.set(e.position, (tiedCount.get(e.position) ?? 0) + 1);
  const points = new Map<string, number>();
  for (const e of top) {
    const last = Math.min(e.position + (tiedCount.get(e.position) ?? 1) - 1, LIMITS.individualRankingSize);
    points.set(e.itemId, (pointsForPosition(e.position) + pointsForPosition(last)) / 2);
  }
  return points;
}
