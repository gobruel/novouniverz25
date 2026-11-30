import "server-only";
/**
 * Histórico de scrobbles de uma pessoa numa janela (todas as páginas).
 * Com a sessão da pessoa (`sk`), a chamada vai assinada: pode ler o histórico
 * mesmo com "ocultar histórico" ligado (a conferir no teste com autorização).
 */
import { LASTFM_QUEUE } from "@/domain/constants";
import type { LfmScrobble } from "@/domain/lastfm-week";
import type { LastfmClient, LastfmResult } from "./client";

interface RecentTracksPage {
  recenttracks: {
    track?: LfmScrobble | LfmScrobble[];
    "@attr": { totalPages: string; total: string; page: string };
  };
}

export interface FetchedScrobbles {
  scrobbles: LfmScrobble[];
  requests: number;
}

export async function fetchScrobbles(
  client: LastfmClient,
  username: string,
  window: { from: number; to: number },
  sessionKey?: string,
): Promise<LastfmResult<FetchedScrobbles>> {
  const scrobbles: LfmScrobble[] = [];
  let page = 1;
  let pages = 1;
  let requests = 0;
  do {
    const params: Record<string, string | number> = { user: username, from: window.from, to: window.to, limit: LASTFM_QUEUE.pageSize, page };
    if (sessionKey) params.sk = sessionKey;
    const r = await client.call<RecentTracksPage>("user.getRecentTracks", params, Boolean(sessionKey));
    requests++;
    if (!r.ok) return r;
    const rt = r.data.recenttracks;
    if (!rt?.["@attr"]) return { ok: false, error: { kind: "temporary", code: "resposta", message: "Resposta inesperada do Last.fm." } };
    pages = Number(rt["@attr"].totalPages) || 1;
    const tracks = rt.track == null ? [] : Array.isArray(rt.track) ? rt.track : [rt.track];
    scrobbles.push(...tracks);
    page++;
  } while (page <= pages);
  return { ok: true, data: { scrobbles, requests } };
}
