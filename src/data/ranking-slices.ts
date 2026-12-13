/**
 * Carregamento sob demanda dos rankings (Fase 2, etapa 2, parte 7): o que
 * ler das posições. Puro (sem Supabase), para testar.
 */
import type { Category } from "@/domain/types";

export type Slices = Map<string, "all" | Set<string>>;

/**
 * Posições a carregar (o resto fica só no índice de semanas com dados):
 * - as da própria pessoa: as mesmas semanas dos outros (o Match do perfil procura
 *   a semana mais recente em que os dois têm dados) e a última com dados. O histórico
 *   inteiro (chart pessoal, Chart Run, Almanaque do perfil) vem ao abrir o Perfil
 *   (ensureUserHistory; plano do tempo de carregamento, etapa 4);
 * - grupo em rascunho: nada aqui. O chart dele é calculado na hora com todos os membros desde a
 *   data inicial (o que mais pesa); vem depois da primeira tela, quando a tela do grupo pede
 *   (draftChartPairs; plano do tempo de carregamento, rascunho em duas partes);
 * - grupo iniciado: só as semanas que ainda não têm chart gravado;
 * - as outras pessoas visíveis: a última semana fechada e a última com dados
 *   (top 5 e Match do perfil, plays na aba Membros).
 */
export function rankingSlices(input: {
  me: string;
  rankings: { user_id: string; week_id: string; category: Category; status: string }[];
  groups: { id: string; status: string; start_date: string }[];
  members: { group_id: string; user_id: string }[];
  closedDates: string[];
  chartHeads: { group_id: string; week_id: string; category: Category }[];
}): Slices {
  const slices: Slices = new Map();
  const add = (user: string, dates: Iterable<string>) => {
    const cur = slices.get(user);
    if (cur === "all") return;
    const set = cur ?? new Set<string>();
    for (const d of dates) set.add(d);
    if (set.size) slices.set(user, set);
  };
  const lastClosed = input.closedDates.at(-1);
  const latestWithData = new Map<string, string>();
  for (const r of input.rankings) {
    if (r.status === "ok" && r.week_id > (latestWithData.get(r.user_id) ?? "")) latestWithData.set(r.user_id, r.week_id);
  }
  for (const [user, week] of latestWithData) add(user, [week, ...(lastClosed ? [lastClosed] : [])]);
  // A própria pessoa: a última semana fechada e as semanas carregadas dos outros.
  add(input.me, [...latestWithData.values(), ...(lastClosed ? [lastClosed] : [])]);

  const stored = new Set(input.chartHeads.map((h) => `${h.group_id}|${h.week_id}|${h.category}`));
  for (const g of input.groups) {
    if (g.status === "draft") continue;
    const weeks = input.closedDates.filter((d) => d >= g.start_date);
    const needed = weeks.filter((d) => ["artist", "track", "album"].some((c) => !stored.has(`${g.id}|${d}|${c}`)));
    if (!needed.length) continue;
    for (const m of input.members.filter((m) => m.group_id === g.id)) add(m.user_id, needed);
  }
  return slices;
}

export interface Pair {
  userId: string;
  weekId: string;
}

/** Pessoas e semanas que o chart de um grupo em rascunho usa (todos os membros, todas as semanas fechadas do grupo). Iniciado: nenhuma, o chart vem gravado. */
export function draftChartPairs(
  group: { status: string; startDate: string; memberships: { userId: string }[] },
  weeks: { id: string; start: string }[],
): Pair[] {
  if (group.status !== "draft") return [];
  const own = weeks.filter((w) => w.start.slice(0, 10) >= group.startDate);
  const users = [...new Set(group.memberships.map((m) => m.userId))];
  return users.flatMap((userId) => own.map((w) => ({ userId, weekId: w.id })));
}

/**
 * Separa o que ainda precisa ser lido: "missing" são semanas com dados cujas posições não estão na
 * memória (a tela espera, com esqueleto); "stale" vieram do cache do aparelho e ainda não foram
 * relidas nesta visita (a tela mostra e atualiza por trás).
 */
export function splitPairs(pairs: Pair[], withData: Set<string>, loaded: Set<string>, stale: Set<string>): { missing: Pair[]; stale: Pair[] } {
  const out = { missing: [] as Pair[], stale: [] as Pair[] };
  for (const p of pairs) {
    const k = `${p.userId}|${p.weekId}`;
    if (!withData.has(k)) continue;
    if (!loaded.has(k)) out.missing.push(p);
    else if (stale.has(k)) out.stale.push(p);
  }
  return out;
}
