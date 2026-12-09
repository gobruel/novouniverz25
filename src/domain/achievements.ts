/**
 * Conquistas (regras › Conquistas › Proposta de sistema, 08/12/2026).
 * Regra pura: recebe as semanas fechadas do grupo, da mais antiga para a mais recente,
 * e devolve, por membro, o nível de cada conquista, a semana em que cada nível foi
 * atingido e o progresso até o próximo. Conquista ganha não se perde.
 * "Item seu" = item em que a pessoa aparece entre os ouvintes naquela semana.
 */
import { ACHIEVEMENT_GOALS, ACHIEVEMENT_POINTS, type AchievementId } from "./constants";

export type { AchievementId };

/** Uma entrada do chart do grupo (só as posições visíveis). */
export interface AchievementEntry {
  itemId: string;
  position: number;
  /** Ouvintes (ids dos membros com o item no top 25). */
  listeners: string[];
}

export interface AchievementWeek {
  weekId: string;
  artist: AchievementEntry[];
  track: AchievementEntry[];
  album: AchievementEntry[];
  /** Membros com dados na semana. */
  withData: string[];
  /** Por membro: gêneros dos artistas do top 25 dele (null = sem gênero). */
  genres: Record<string, (string | null)[]>;
  /** Por membro: soma dos plays do top 25 dele. */
  plays: Record<string, number>;
}

/** Contagens do Feed (somam tudo, sem data por semana). */
export interface FeedTotals {
  posts: number;
  comments: number;
  reactionsReceived: number;
}

export interface EarnedTier {
  /** 1 = Bronze (ou marco), 2 = Prata, 3 = Ouro. */
  tier: number;
  /** Semana em que a meta foi atingida; null nas do Feed. */
  weekId: string | null;
}

export interface AchievementProgress {
  id: AchievementId;
  /** 0 = bloqueada. */
  tier: number;
  /** Valor atual (o melhor, nas que medem recorde). */
  value: number;
  /** Meta do próximo nível; null = no nível máximo. */
  nextGoal: number | null;
  earned: EarnedTier[];
}

export interface MemberAchievements {
  userId: string;
  list: AchievementProgress[];
  points: number;
  /** Índice da última semana que somou pontos (desempate: quem chegou antes). */
  reachedAt: number;
}

const CATS = ["artist", "track", "album"] as const;

/** Valores de cada conquista por membro, semana a semana. */
type Series = Map<AchievementId, number[]>;

function seriesFor(weeks: AchievementWeek[], userId: string, artistKey: (itemId: string) => string | undefined): Series {
  const s: Series = new Map();
  const push = (id: AchievementId, v: number) => (s.get(id) ?? s.set(id, []).get(id)!).push(v);

  const seen = new Set<string>();
  const ones = new Set<string>();
  const soloDebuts = new Set<string>();
  const trendsetter = new Set<string>();
  let debuts = 0, firstOne = 0, lockBest = 0, pak = 0, top10 = 0, solo = 0, eclectic = 0, marathon = 0, streak = 0, streakBest = 0, veteran = 0;
  const lockRun: Record<string, { item?: string; len: number }> = {};

  weeks.forEach((w) => {
    const mine = (e: AchievementEntry) => e.listeners.includes(userId);
    for (const cat of CATS) {
      for (const e of w[cat]) {
        const key = `${cat}:${e.itemId}`;
        const isDebut = !seen.has(key);
        if (isDebut && mine(e)) debuts += 1;
        if (isDebut && e.listeners.length === 1 && mine(e)) soloDebuts.add(key);
        if (!isDebut && soloDebuts.has(key) && e.listeners.some((l) => l !== userId)) trendsetter.add(key);
        if (e.position === 1 && mine(e)) {
          firstOne += 1;
          ones.add(key);
        }
        if (e.position <= 10 && mine(e)) {
          top10 += 1;
          if (e.listeners.length === 1) solo += 1;
        }
      }
      const top = w[cat].find((e) => e.position === 1);
      const run = lockRun[cat] ?? { len: 0 };
      if (top && mine(top)) lockRun[cat] = { item: top.itemId, len: run.item === top.itemId ? run.len + 1 : 1 };
      else lockRun[cat] = { len: 0 };
      lockBest = Math.max(lockBest, lockRun[cat].len);
    }
    for (const cat of CATS) for (const e of w[cat]) seen.add(`${cat}:${e.itemId}`);

    const tops = CATS.map((c) => w[c].find((e) => e.position === 1));
    if (tops.every((t) => t && mine(t))) {
      const keys = tops.map((t) => artistKey(t!.itemId));
      if (keys[0] && keys.every((k) => k === keys[0])) pak += 1;
    }

    const genres = new Set((w.genres[userId] ?? []).filter(Boolean));
    eclectic = Math.max(eclectic, genres.size);
    marathon = Math.max(marathon, w.plays[userId] ?? 0);
    if (w.withData.includes(userId)) {
      veteran += 1;
      streak += 1;
    } else streak = 0;
    streakBest = Math.max(streakBest, streak);

    push("debutou", debuts);
    push("primeiro-1", firstOne);
    push("hitmaker", ones.size);
    push("lock", lockBest);
    push("pak", pak);
    push("top10", top10);
    push("voz-solo", solo);
    push("tendencia", trendsetter.size);
    push("ecletico", eclectic);
    push("maratona", marathon);
    push("presenca", streakBest);
    push("veterano", veteran);
  });
  return s;
}

function progressFrom(id: AchievementId, values: number[], fixed?: number): AchievementProgress {
  const goals = ACHIEVEMENT_GOALS[id];
  const earned: EarnedTier[] = [];
  goals.forEach((goal, i) => {
    if (fixed !== undefined) {
      if (fixed >= goal) earned.push({ tier: i + 1, weekId: null });
      return;
    }
    const at = values.findIndex((v) => v >= goal);
    if (at >= 0) earned.push({ tier: i + 1, weekId: String(at) });
  });
  const value = fixed ?? values[values.length - 1] ?? 0;
  return { id, tier: earned.length, value, nextGoal: goals[earned.length] ?? null, earned };
}

const pointsOf = (p: AchievementProgress) => (p.tier === 0 ? 0 : ACHIEVEMENT_POINTS[ACHIEVEMENT_GOALS[p.id].length === 1 ? 0 : p.tier]);

/**
 * Conquistas de cada membro, ordenadas pelo ranking do grupo
 * (mais pontos; empate: quem chegou antes ao total).
 */
export function groupAchievements(
  weeks: AchievementWeek[],
  members: string[],
  artistKey: (itemId: string) => string | undefined,
  feed: Record<string, FeedTotals> = {},
): MemberAchievements[] {
  const result = members.map((userId) => {
    const s = seriesFor(weeks, userId, artistKey);
    const f = feed[userId];
    const list: AchievementProgress[] = (Object.keys(ACHIEVEMENT_GOALS) as AchievementId[]).map((id) => {
      if (id === "puxa-conversa") return progressFrom(id, [], f?.posts ?? 0);
      if (id === "comentarista") return progressFrom(id, [], f?.comments ?? 0);
      if (id === "querido") return progressFrom(id, [], f?.reactionsReceived ?? 0);
      return progressFrom(id, s.get(id) ?? []);
    });
    // weekId guarda o índice da semana até aqui; vira o id no fim.
    let reachedAt = -1;
    for (const p of list) for (const e of p.earned) if (e.weekId !== null) reachedAt = Math.max(reachedAt, Number(e.weekId));
    for (const p of list) for (const e of p.earned) if (e.weekId !== null) e.weekId = weeks[Number(e.weekId)].weekId;
    return { userId, list, points: list.reduce((sum, p) => sum + pointsOf(p), 0), reachedAt };
  });
  return result.sort((a, b) => b.points - a.points || a.reachedAt - b.reachedAt || a.userId.localeCompare(b.userId));
}

/** Raridade: quantos membros têm a conquista (qualquer nível). */
export function holders(all: MemberAchievements[], id: AchievementId): number {
  return all.filter((m) => (m.list.find((p) => p.id === id)?.tier ?? 0) > 0).length;
}
