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
 * - grupo em rascunho: todos os membros, desde a data inicial (o chart é calculado na hora);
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
    const weeks = input.closedDates.filter((d) => d >= g.start_date);
    const needed =
      g.status === "draft" ? weeks : weeks.filter((d) => ["artist", "track", "album"].some((c) => !stored.has(`${g.id}|${d}|${c}`)));
    if (!needed.length) continue;
    for (const m of input.members.filter((m) => m.group_id === g.id)) add(m.user_id, needed);
  }
  return slices;
}
