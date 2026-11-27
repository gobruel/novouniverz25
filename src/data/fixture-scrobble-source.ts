/**
 * Fonte fictícia dos rankings semanais: lê a fixture (rankings.ts).
 * Mesma interface que a fonte Last.fm terá na Parte C.
 */
import type { ScrobbleSource, WeeklyFetchResult } from "@/domain/scrobble-source";
import type { Category } from "@/domain/types";
import { syncFailures, userWeeklyRankings } from "./fixtures/rankings";

export function fixtureWeeklyRanking(userId: string, weekId: string, category: Category): WeeklyFetchResult {
  const failed = syncFailures.find((f) => f.userId === userId && f.weekId === weekId);
  if (failed) return { status: "failed", failure: failed.failure, message: "A busca no Last.fm falhou." };
  const ranking = userWeeklyRankings.find((r) => r.userId === userId && r.weekId === weekId && r.category === category);
  return { status: "ok", entries: ranking?.entries ?? [] };
}

export const fixtureScrobbleSource: ScrobbleSource = {
  async fetchWeeklyRanking(userId, weekId, category) {
    return fixtureWeeklyRanking(userId, weekId, category);
  },
};
