import "server-only";
/** Busca de músicas no Last.fm (track.search) para a música do perfil (decidido em 01/12/2026). */
import { bestImage } from "@/domain/lastfm-week";
import type { LastfmClient, LastfmResult } from "./client";

export interface TrackSearchHit {
  name: string;
  artist: string;
  imageUrl: string | null;
}

interface RawTrack {
  name?: string;
  artist?: string;
  image?: { "#text"?: string; size?: string }[];
}

interface TrackSearchResponse {
  results?: { trackmatches?: { track?: RawTrack[] | RawTrack } };
}

export const TRACK_SEARCH_LIMIT = 10;

/** Tira resultados sem nome ou artista e repetidos (mesmo nome e artista). */
export function parseTrackSearch(data: TrackSearchResponse): TrackSearchHit[] {
  const raw = data.results?.trackmatches?.track;
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const seen = new Set<string>();
  const out: TrackSearchHit[] = [];
  for (const t of list) {
    const name = t.name?.trim();
    const artist = t.artist?.trim();
    if (!name || !artist) continue;
    const key = `${name.toLowerCase()}\u0000${artist.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ name, artist, imageUrl: bestImage(t.image) });
  }
  return out.slice(0, TRACK_SEARCH_LIMIT);
}

export async function searchTracks(client: Pick<LastfmClient, "call">, query: string): Promise<LastfmResult<TrackSearchHit[]>> {
  const r = await client.call<TrackSearchResponse>("track.search", { track: query, limit: TRACK_SEARCH_LIMIT * 2 });
  if (!r.ok) return r;
  return { ok: true, data: parseTrackSearch(r.data) };
}
