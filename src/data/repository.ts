/**
 * Acesso aos dados. As telas usam estas funções, nunca a fixture direto.
 * Na Fase 2 a implementação troca para Supabase sem mudar as assinaturas.
 *
 * Tudo vem do banco em memória (data/mock-store.ts): no modo simulado, a
 * fixture; no modo Supabase, o que a pessoa logada pode ver. Os charts, do motor.
 */
import type { Category, Friendship, Group, GroupWeekChart, MusicItem, User, UserWeeklyRanking, Week } from "@/domain/types";
import { closingChart, withStoredCharts } from "@/domain/stored-charts";
import { activeMembers } from "@/domain/group-rules";
import { buildGroupCharts } from "@/domain/chart-engine";
import { isSupabaseMode } from "@/lib/supabase";
import { DEFAULT_SIMULATED_USER, getDb } from "./mock-store";

// ---------- Usuários e sessão ----------

export function getUser(id: string): User | undefined {
  return getDb().users.find((u) => u.id === id);
}

export function listUsers(): User[] {
  return getDb().users;
}

/** Usuário pelo @ (sem "@", sem diferenciar maiúsculas). Contas removidas não aparecem. */
export function getUserByHandle(handle: string): User | undefined {
  const h = handle.replace(/^@+/, "").toLowerCase();
  return getDb().users.find((u) => !u.removed && u.handle.toLowerCase() === h);
}

/** Todas as amizades e pedidos. */
export function listFriendships(): Friendship[] {
  return getDb().friendships;
}

/** Todos os grupos (para as regras de grupos em comum). */
export function listAllGroups(): Group[] {
  return getDb().groups;
}

/** Alguém fez login (ou cadastro) na simulação? Sem isso, as telas internas abrem como Gabriel. */
export function hasSession(): boolean {
  return getDb().session.userId !== null;
}

/**
 * Usuário logado. No modo simulado, Gabriel quando ninguém fez login; no modo
 * Supabase, "" sem login (as telas internas mandam para o login antes).
 */
export function getCurrentUserId(): string {
  return getDb().session.userId ?? (isSupabaseMode ? "" : DEFAULT_SIMULATED_USER);
}

// ---------- Grupos ----------

export function getGroup(id: string): Group | undefined {
  return getDb().groups.find((g) => g.id === id);
}

export function findGroupByInviteCode(code: string): Group | undefined {
  return getDb().groups.find((g) => g.inviteCode.toUpperCase() === code.toUpperCase());
}

/** Grupos em que o usuário participa (sem os que ele já deixou). */
export function listGroupsForUser(userId: string): Group[] {
  return getDb().groups.filter((g) => activeMembers(g).some((m) => m.userId === userId));
}

/** Membros ativos do grupo, com os dados de usuário. */
export function listActiveMembers(group: Group): User[] {
  return activeMembers(group)
    .map((m) => getUser(m.userId))
    .filter((u): u is User => Boolean(u));
}

/**
 * Grupo principal do usuário: o escolhido por ele, se ainda participar;
 * senão o primeiro da lista.
 */
export function getPrimaryGroupId(userId: string): string | null {
  const mine = listGroupsForUser(userId);
  const chosen = getDb().session.primaryGroupByUser[userId];
  if (chosen && mine.some((g) => g.id === chosen)) return chosen;
  return mine[0]?.id ?? null;
}

// ---------- Itens ----------

export function getItem(id: string): MusicItem | undefined {
  return getDb().catalog.items.find((i) => i.id === id);
}

// ---------- Semanas, rankings e charts ----------

/** Semanas fechadas desde a data inicial do grupo, da mais antiga para a mais recente. */
/**
 * Semanas do grupo, da mais antiga para a mais recente. Grupo iniciado também
 * mostra a semana em fechamento (a rotina ainda espera alguém); no rascunho,
 * o chart só existe para semanas fechadas.
 */
export function listWeeksForGroup(group: Group): Week[] {
  const { weeks, closingWeeks } = getDb().catalog;
  const all = group.status === "started" ? [...weeks, ...closingWeeks].sort((a, b) => a.id.localeCompare(b.id)) : weeks;
  return all.filter((w) => w.start.slice(0, 10) >= group.startDate);
}

/** Todas as semanas fechadas, da mais antiga para a mais recente. */
export function listClosedWeeks(): Week[] {
  return getDb().catalog.weeks;
}

/** Semanas em que o usuário tem dados (pelo índice, sem depender das posições carregadas). */
export function userWeeksWithData(userId: string): Set<string> {
  const { rankingIndex, rankings } = getDb().catalog;
  if (rankingIndex) return new Set(rankingIndex.filter((r) => r.userId === userId && r.hasData).map((r) => r.weekId));
  return new Set(rankings.filter((r) => r.userId === userId && r.entries.length > 0).map((r) => r.weekId));
}

/** Rankings semanais do usuário (todas as categorias). */
export function listUserRankings(userId: string): UserWeeklyRanking[] {
  return getDb().catalog.rankings.filter((r) => r.userId === userId);
}

export function getUserWeeklyRanking(userId: string, weekId: string, category: Category): UserWeeklyRanking | undefined {
  return getDb().catalog.rankings.find((r) => r.userId === userId && r.weekId === weekId && r.category === category);
}

/** A busca da semana do usuário falhou até o prazo (fecha sem os dados dele). */
export function hasSyncFailure(userId: string, weekId: string): boolean {
  return getDb().catalog.syncFailures.some((f) => f.userId === userId && f.weekId === weekId);
}

/**
 * Charts calculados pelo motor, guardados enquanto o grupo não muda.
 * No banco simulado, toda alteração troca o objeto do grupo; no rascunho,
 * isso recalcula o chart a cada entrada ou saída.
 */
const chartCache = new WeakMap<Group, Map<Category, GroupWeekChart[]>>();

function groupCharts(group: Group, category: Category): GroupWeekChart[] {
  let byCategory = chartCache.get(group);
  if (!byCategory) chartCache.set(group, (byCategory = new Map()));
  let charts = byCategory.get(category);
  if (!charts) {
    const { closingWeeks, storedCharts } = getDb().catalog;
    const closing = new Set(closingWeeks.map((w) => w.id));
    const weeks = listWeeksForGroup(group);
    const closedWeeks = weeks.filter((w) => !closing.has(w.id));
    const computed = buildGroupCharts({
      group,
      weeks: closedWeeks,
      category,
      rankingOf: (userId, weekId) => getUserWeeklyRanking(userId, weekId, category)?.entries,
      syncFailed: hasSyncFailure,
      names: getItem,
    });
    // Grupo iniciado: vale o chart gravado e congelado pelo servidor; semana fechando sem chart = "em fechamento".
    const stored = new Map(storedCharts.filter((c) => c.groupId === group.id && c.category === category).map((c) => [c.weekId, c]));
    charts = group.status === "started" ? withStoredCharts(weeks, computed, stored) : computed;
    if (group.status === "started") {
      for (const w of weeks) if (closing.has(w.id) && !stored.has(w.id)) charts.push(closingChart(group.id, w.id, category));
    }
    byCategory.set(category, charts);
  }
  return charts;
}

/** Chart do grupo na semana, calculado pelo motor a partir dos rankings guardados. */
export function getGroupWeekChart(groupId: string, weekId: string, category: Category): GroupWeekChart | undefined {
  const group = getGroup(groupId);
  if (!group) return undefined;
  return groupCharts(group, category).find((c) => c.weekId === weekId);
}

/** Grupo pelo identificador da URL. */
export function getGroupBySlug(slug: string): Group | undefined {
  return getDb().groups.find((g) => g.slug === slug);
}
