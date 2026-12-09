/**
 * Motor do chart do grupo (regras-do-univer25.md › Cálculo do ranking,
 * Ciclo de vida do grupo, Sincronização; prioridades.md › Parte B).
 *
 * Calcula o chart a partir dos rankings individuais já guardados, sem chamar
 * o Last.fm. Funções puras: quem chama entrega grupo, semanas, rankings e itens.
 *
 * 1. Ranking individual primeiro (top 25 de cada membro que conta na semana).
 * 2. Cada posição individual vale pontos (25 → 1); quem não tem o item, 0.
 * 3. A soma dos membros ordena o chart. Desempate: plays (soma entre quem tem o
 *    item no top 25), nome normalizado, artista normalizado e, por fim, o ID interno.
 * 4. O chart exibe o Top N do grupo (10, 15 ou 25). É nele que se calculam
 *    NEW, RE, subida, queda, pico, semanas no chart, Chart Run e saídas.
 *
 * Rascunho: as semanas são recalculadas a cada entrada (é só chamar de novo
 * com os membros atuais). Depois de iniciado, cada semana fechada não muda,
 * porque quem entra só conta a partir da próxima semana inteira e quem sai
 * deixa de contar só nas semanas que fecham depois da saída.
 */
import { itemHistory, positionsOf, weekStats, type WeekPositions } from "./chart-history";
import { nextFullWeekStart } from "./group-rules";
import { compareItemsByName, type ItemNames } from "./item-identity";
import type {
  Category,
  ChartListener,
  Group,
  GroupChartEntry,
  GroupWeekChart,
  Membership,
  UserRankingEntry,
  Week,
} from "./types";
import { pointsForPosition, topIndividual } from "./weekly-ranking";

// ---------- Quem conta em cada semana ----------

const day = (iso: string) => iso.slice(0, 10);

/**
 * Sexta-feira a partir da qual o membro conta.
 * - Entrou no rascunho (antes de "Iniciar grupo"): desde a data inicial.
 * - Entrou depois de iniciado: a próxima semana inteira depois da entrada
 *   (a registrada na entrada, se houver).
 */
export function countsFromWeekStart(group: Group, membership: Membership): string {
  if (membership.countsFromWeekId) return membership.countsFromWeekId.replace(/^w-/, "");
  const joinedAfterStart = group.startedAt !== undefined && membership.joinedAt > group.startedAt;
  if (!joinedAfterStart) return group.startDate;
  const next = nextFullWeekStart(new Date(membership.joinedAt));
  return next > group.startDate ? next : group.startDate;
}

/**
 * O membro conta na semana se ela começa a partir de quando ele passa a contar
 * e se ele ainda é membro no fechamento (saiu depois do fim da semana).
 */
export function membershipCountsInWeek(group: Group, membership: Membership, week: Week): boolean {
  if (day(week.start) < countsFromWeekStart(group, membership)) return false;
  if (membership.leftAt && new Date(membership.leftAt).getTime() <= new Date(week.end).getTime()) return false;
  return true;
}

/** Membros que contam na semana, na ordem do grupo. Quem saiu e voltou conta se alguma das entradas cobre a semana. */
export function countingMemberIds(group: Group, week: Week): string[] {
  const ids: string[] = [];
  for (const m of group.memberships) {
    if (!ids.includes(m.userId) && membershipCountsInWeek(group, m, week)) ids.push(m.userId);
  }
  return ids;
}

// ---------- Ranking do grupo numa semana ----------

export interface MemberRanking {
  userId: string;
  entries: UserRankingEntry[];
}

export interface GroupRankedItem {
  itemId: string;
  position: number;
  points: number;
  plays: number;
  /** Só quem tem o item no top 25, por plays decrescentes. */
  listeners: ChartListener[];
}

/** Pico e semanas no chart do item até a semana anterior (desempate do chart semanal). */
export type PriorChartStats = (itemId: string) => { peak: number; weeks: number } | undefined;

/**
 * Ranking completo do grupo na semana (todos os itens com pontos), já desempatado.
 * Desempate único (09/12/2026): pontos, plays, pico e semanas até a semana anterior
 * (estreias empatam nos dois) e nome.
 */
export function rankGroupWeek(members: MemberRanking[], names: ItemNames, prior: PriorChartStats = () => undefined): GroupRankedItem[] {
  const byItem = new Map<string, { points: number; plays: number; listeners: ChartListener[] }>();
  for (const member of members) {
    for (const entry of topIndividual(member.entries)) {
      const acc = byItem.get(entry.itemId) ?? { points: 0, plays: 0, listeners: [] };
      acc.points += pointsForPosition(entry.position);
      acc.plays += entry.plays;
      acc.listeners.push({ userId: member.userId, plays: entry.plays });
      byItem.set(entry.itemId, acc);
    }
  }

  const byName = compareItemsByName(names);
  const rows = [...byItem.entries()].map(([itemId, acc]) => ({ itemId, ...acc }));
  const peakOf = (id: string) => prior(id)?.peak ?? Number.POSITIVE_INFINITY;
  const weeksOf = (id: string) => prior(id)?.weeks ?? 0;
  rows.sort(
    (a, b) =>
      b.points - a.points ||
      b.plays - a.plays ||
      (peakOf(a.itemId) === peakOf(b.itemId) ? 0 : peakOf(a.itemId) < peakOf(b.itemId) ? -1 : 1) ||
      weeksOf(b.itemId) - weeksOf(a.itemId) ||
      byName(a.itemId, b.itemId),
  );
  return rows.map((r, i) => ({
    itemId: r.itemId,
    position: i + 1,
    points: r.points,
    plays: r.plays,
    // Plays iguais mantêm a ordem dos membros no grupo.
    listeners: [...r.listeners].sort((x, y) => y.plays - x.plays),
  }));
}

// ---------- Charts do grupo ----------

export interface GroupChartInput {
  group: Group;
  /** Semanas fechadas do grupo, da mais antiga para a mais recente. */
  weeks: Week[];
  category: Category;
  /** Ranking guardado do usuário; undefined = nada guardado para a semana. */
  rankingOf: (userId: string, weekId: string) => UserRankingEntry[] | undefined;
  /** A busca da semana falhou até o prazo: o membro fecha sem dados (0 pontos). */
  syncFailed: (userId: string, weekId: string) => boolean;
  names: ItemNames;
}

/** Chart de cada semana fechada do grupo, numa categoria. */
export function buildGroupCharts(input: GroupChartInput): GroupWeekChart[] {
  const { group, weeks, category } = input;
  const history: WeekPositions[] = [];
  const charts: GroupWeekChart[] = [];

  weeks.forEach((week, weekIndex) => {
    const memberIds = countingMemberIds(group, week);
    const unavailableUserIds = memberIds.filter((id) => input.syncFailed(id, week.id));
    const members: MemberRanking[] = memberIds
      .filter((id) => !unavailableUserIds.includes(id))
      .map((userId) => ({ userId, entries: input.rankingOf(userId, week.id) ?? [] }));

    const prior: PriorChartStats = (itemId) => {
      let peak = Number.POSITIVE_INFINITY;
      let count = 0;
      for (const positions of history) {
        const p = positions?.get(itemId);
        if (p === undefined) continue;
        count += 1;
        peak = Math.min(peak, p);
      }
      return count > 0 ? { peak, weeks: count } : undefined;
    };
    const shown = rankGroupWeek(members, input.names, prior).filter((r) => r.position <= group.chartSize);
    history.push(positionsOf(shown));

    const entries: GroupChartEntry[] = shown.map((r) => ({ ...r, ...itemHistory(history, weekIndex, r.itemId) }));
    charts.push({
      groupId: group.id,
      weekId: week.id,
      category,
      status: "closed",
      provisional: false,
      entries,
      stats: weekStats(entries, weekIndex > 0 ? history[weekIndex - 1] : null),
      unavailableUserIds,
    });
  });
  return charts;
}
