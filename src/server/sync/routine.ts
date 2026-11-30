import "server-only";
/**
 * Rotina semanal (regras › Last.fm › Sincronização; Ciclo de vida do grupo).
 * Roda de tempos em tempos (agendada no servidor ou por comando) e é idempotente:
 *  1. abre o fechamento da semana que acabou (cada pessoa conectada entra na fila uma vez);
 *  2. processa a fila até o limite de tempo;
 *  3. passadas 48 h, quem ainda não tem o ranking fecha a semana sem dados;
 *  4. grava e congela o chart de cada grupo iniciado quando todos os membros
 *     que contam têm o ranking (também as semanas antigas que ainda não têm chart);
 *  5. fecha a semana quando ninguém mais está pendente.
 * O chart do grupo sai dos rankings guardados, sem chamar o Last.fm.
 * Grupos em rascunho continuam calculados na hora (o chart muda a cada entrada).
 */
import { buildGroupCharts, countingMemberIds } from "@/domain/chart-engine";
import type { ItemNames } from "@/domain/item-identity";
import type { Category, Group, GroupWeekChart, UserRankingEntry } from "@/domain/types";
import { weekFromFriday } from "@/domain/week-calendar";
import { isPastDeadline, readyToClose, stillWaiting, weekToOpen, type RankingState } from "@/domain/week-closing";

const CATEGORIES: Category[] = ["artist", "track", "album"];

export interface StoredRanking {
  userId: string;
  /** Sexta "AAAA-MM-DD". */
  week: string;
  category: Category;
  state: RankingState;
  entries: UserRankingEntry[];
}

export interface RoutineStore {
  openWeek(friday: string): Promise<number>;
  /** Semanas com status (sexta → closing | closed), em ordem. */
  weeks(): Promise<Map<string, "closing" | "closed">>;
  connectedUserIds(): Promise<Set<string>>;
  /** Estado do ranking (categoria artista) de cada pessoa na semana. */
  rankingStates(friday: string): Promise<Map<string, RankingState>>;
  markUnavailable(userId: string, friday: string): Promise<void>;
  /** Grupos iniciados, com todas as participações (inclusive de quem saiu). */
  startedGroups(): Promise<Group[]>;
  /** "sexta|categoria" dos charts já gravados do grupo. */
  storedCharts(groupId: string): Promise<Set<string>>;
  rankingsOf(userIds: string[]): Promise<StoredRanking[]>;
  itemNames(): Promise<ItemNames>;
  saveChart(chart: GroupWeekChart, friday: string, members: { userId: string; hadData: boolean }[]): Promise<void>;
  closeWeek(friday: string): Promise<void>;
  /** Apaga as notificações antigas (NOTIFICATIONS.retentionDays); devolve quantas. */
  purgeNotifications?(): Promise<number>;
}

export interface RoutineReport {
  opened: { week: string; queued: number };
  jobs: number;
  /** Fotos de artista achadas no Deezer para itens que estavam sem. */
  images: number;
  unavailable: number;
  charts: number;
  closedWeeks: string[];
  /** Notificações antigas apagadas. */
  purged: number;
  /** Artistas que ganharam gênero (Mix de gêneros); ausente quando a rotina não procura. */
  genres?: number;
  /** Sobrou artista sem gênero quando o tempo acabou (a rota chama outra rodada). */
  genresPending?: boolean;
}

export async function runRoutine(deps: {
  store: RoutineStore;
  /** Processa a fila até o horário (ms). */
  processQueue?: (deadline: number) => Promise<number>;
  /** Procura fotos que faltam (até o horário). */
  fillImages?: (deadline: number) => Promise<number>;
  /** Procura o gênero dos artistas (até o horário). */
  fillGenres?: (deadline: number) => Promise<{ found: number; pending: boolean }>;
  now?: () => Date;
  deadline?: number;
  log?: (msg: string) => void;
}): Promise<RoutineReport> {
  const { store } = deps;
  const now = () => deps.now?.() ?? new Date();
  const report: RoutineReport = { opened: { week: weekToOpen(now()), queued: 0 }, jobs: 0, images: 0, unavailable: 0, charts: 0, closedWeeks: [], purged: 0 };

  // 1. Abre a semana que acabou.
  report.opened.queued = await store.openWeek(report.opened.week);

  // 2. Fila.
  if (deps.processQueue) report.jobs = await deps.processQueue(deps.deadline ?? Date.now() + 50_000);
  if (deps.fillImages) report.images = await deps.fillImages(deps.deadline ?? Date.now() + 50_000);
  if (deps.fillGenres) {
    const g = await deps.fillGenres(deps.deadline ?? Date.now() + 50_000);
    report.genres = g.found;
    report.genresPending = g.pending;
  }

  // 3. Prazo de 48 h nas semanas em fechamento.
  const weeks = await store.weeks();
  const connected = await store.connectedUserIds();
  const states = new Map<string, Map<string, RankingState>>();
  for (const [friday, status] of weeks) {
    if (status !== "closing") continue;
    let s = await store.rankingStates(friday);
    if (isPastDeadline(friday, now())) {
      for (const userId of stillWaiting(connected, s)) {
        await store.markUnavailable(userId, friday);
        report.unavailable++;
      }
      if (report.unavailable) s = await store.rankingStates(friday);
    }
    states.set(friday, s);
  }
  const stateOf = async (friday: string) => {
    let s = states.get(friday);
    if (!s) states.set(friday, (s = await store.rankingStates(friday)));
    return s;
  };

  // 4. Charts dos grupos iniciados.
  const groups = await store.startedGroups();
  const names = groups.length ? await store.itemNames() : () => undefined;
  for (const group of groups) {
    const fridays = [...weeks.keys()].filter((f) => f >= group.startDate).sort();
    const stored = await store.storedCharts(group.id);
    const pending = fridays.filter((f) => CATEGORIES.some((c) => !stored.has(`${f}|${c}`)));
    if (!pending.length) continue;

    const memberIds = [...new Set(group.memberships.map((m) => m.userId))];
    const rankings = await store.rankingsOf(memberIds);
    const byKey = new Map(rankings.map((r) => [`${r.userId}|${r.week}|${r.category}`, r]));
    const weekObjs = fridays.map(weekFromFriday);

    for (const friday of pending) {
      const week = weekFromFriday(friday);
      const counting = countingMemberIds(group, week);
      if (!readyToClose(counting, await stateOf(friday), connected)) continue;
      // A semana entra no chart com o histórico de todas as anteriores do grupo (movimento, pico, Chart Run).
      const upTo = weekObjs.filter((w) => w.id <= week.id);
      for (const category of CATEGORIES) {
        if (stored.has(`${friday}|${category}`)) continue;
        const charts = buildGroupCharts({
          group,
          weeks: upTo,
          category,
          rankingOf: (u, w) => byKey.get(`${u}|${w.slice(2)}|${category}`)?.entries,
          syncFailed: (u, w) => byKey.get(`${u}|${w.slice(2)}|${category}`)?.state === "failed",
          names,
        });
        const chart = charts.at(-1)!;
        const members = counting.map((userId) => {
          const r = byKey.get(`${userId}|${friday}|${category}`);
          return { userId, hadData: Boolean(r && r.state !== "failed") };
        });
        await store.saveChart(chart, friday, members);
        report.charts++;
      }
      deps.log?.(`chart do grupo ${group.slug}, semana ${friday}: gravado e congelado`);
    }
  }

  // 5. Fecha as semanas sem ninguém pendente.
  for (const [friday, status] of weeks) {
    if (status !== "closing") continue;
    if (stillWaiting(connected, await stateOf(friday)).length === 0) {
      await store.closeWeek(friday);
      report.closedWeeks.push(friday);
    }
  }

  // 6. Limpeza das notificações antigas.
  if (store.purgeNotifications) report.purged = await store.purgeNotifications();
  return report;
}
