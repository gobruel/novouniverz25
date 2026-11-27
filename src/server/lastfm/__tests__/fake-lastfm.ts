/** Last.fm falso para os testes: responde pelo `method` e pelos parâmetros, e conta as chamadas. */
import { LastfmClient } from "../client";

export type Handler = (params: URLSearchParams) => { status?: number; body: unknown } | Error;

export function fakeClient(handler: Handler) {
  let clock = 1_700_000_000_000;
  const sleeps: number[] = [];
  const calls: URLSearchParams[] = [];
  const client = new LastfmClient({
    apiKey: "chave",
    sharedSecret: "segredo",
    now: () => clock,
    sleep: async (ms) => {
      sleeps.push(ms);
      clock += ms;
    },
    fetch: (async (url: string) => {
      const params = new URL(url).searchParams;
      calls.push(params);
      const r = handler(params);
      if (r instanceof Error) throw r;
      return new Response(JSON.stringify(r.body), { status: r.status ?? 200, headers: { "Content-Type": "application/json" } });
    }) as typeof fetch,
  });
  return { client, sleeps, calls, advance: (ms: number) => (clock += ms), now: () => clock };
}

/** Um scrobble no formato do user.getRecentTracks. */
export function scrobble(
  uts: number,
  artist: string,
  track: string,
  extra: { album?: string; albumMbid?: string; artistMbid?: string; mbid?: string; image?: string; nowplaying?: boolean } = {},
) {
  return {
    name: track,
    mbid: extra.mbid ?? "",
    artist: { "#text": artist, mbid: extra.artistMbid ?? "" },
    album: { "#text": extra.album ?? "", mbid: extra.albumMbid ?? "" },
    image: [
      { size: "small", "#text": extra.image ? extra.image + "?s" : "" },
      { size: "extralarge", "#text": extra.image ?? "" },
    ],
    ...(extra.nowplaying ? { "@attr": { nowplaying: "true" } } : { date: { uts: String(uts) } }),
  };
}

export function recentTracksBody(tracks: unknown[], page = 1, totalPages = 1) {
  return { recenttracks: { track: tracks, "@attr": { page: String(page), totalPages: String(totalPages), total: String(tracks.length) } } };
}
