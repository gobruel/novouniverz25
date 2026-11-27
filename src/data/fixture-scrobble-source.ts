/**
 * Fonte fictícia dos rankings semanais: lê a fixture (rankings.ts).
 * Mesma interface que a fonte Last.fm (server/lastfm/source.ts).
 */
import type { ScrobbleSource, WeekFetchResult, WeeklyFetchResult } from "@/domain/scrobble-source";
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
  async fetchWeek(userId, weekId): Promise<WeekFetchResult> {
    const artist = fixtureWeeklyRanking(userId, weekId, "artist");
    if (artist.status === "failed") return artist;
    const track = fixtureWeeklyRanking(userId, weekId, "track");
    const album = fixtureWeeklyRanking(userId, weekId, "album");
    return {
      status: "ok",
      rankings: { artist: artist.entries, track: track.status === "ok" ? track.entries : [], album: album.status === "ok" ? album.entries : [] },
    };
  },
};
