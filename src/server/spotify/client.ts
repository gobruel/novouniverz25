/**
 * Spotify Web API (app Personal, conta do Gabriel por enquanto). Só no servidor.
 * O refresh token da conta que autorizou fica em SPOTIFY_REFRESH_TOKEN; nada disto vai ao navegador.
 * Rotas atuais (fev/2026): POST /me/playlists, PUT /playlists/{id}, PUT /playlists/{id}/items, GET /search (limit ≤ 10).
 */
import "server-only";
import type { SpotifyCandidate } from "@/domain/spotify-playlist";

const ACCOUNTS = "https://accounts.spotify.com";
const API = "https://api.spotify.com/v1";
const TIMEOUT_MS = 8000;

/** Escopo único: criar e mudar playlists públicas. */
export const SPOTIFY_SCOPE = "playlist-modify-public";

export type SpotifyErrorCode = "not-configured" | "auth" | "forbidden" | "quota" | "rate-limit" | "unavailable";

export class SpotifyError extends Error {
  constructor(public code: SpotifyErrorCode, message: string) {
    super(message);
  }
}

export function spotifyCredentials() {
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  return id && secret ? { id, secret } : null;
}

function basicAuth(id: string, secret: string) {
  return `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`;
}

/** Troca o código da autorização (uma vez só, no callback local) pelos tokens. */
export async function exchangeCode(code: string, redirectUri: string): Promise<{ refreshToken: string }> {
  const creds = spotifyCredentials();
  if (!creds) throw new SpotifyError("not-configured", "SPOTIFY_CLIENT_ID/SECRET ausentes");
  const res = await fetch(`${ACCOUNTS}/api/token`, {
    method: "POST",
    headers: { Authorization: basicAuth(creds.id, creds.secret), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: redirectUri }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const data = (await res.json().catch(() => null)) as { refresh_token?: string } | null;
  if (!res.ok || !data?.refresh_token) throw new SpotifyError("auth", `token: ${res.status}`);
  return { refreshToken: data.refresh_token };
}

let cached: { token: string; until: number } | null = null;

async function accessToken(): Promise<string> {
  if (cached && cached.until > Date.now()) return cached.token;
  const creds = spotifyCredentials();
  const refresh = process.env.SPOTIFY_REFRESH_TOKEN;
  if (!creds || !refresh) throw new SpotifyError("not-configured", "Spotify não configurado");
  const res = await fetch(`${ACCOUNTS}/api/token`, {
    method: "POST",
    headers: { Authorization: basicAuth(creds.id, creds.secret), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refresh }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const data = (await res.json().catch(() => null)) as { access_token?: string; expires_in?: number } | null;
  // Refresh recusado: é preciso autorizar de novo (/api/spotify/autorizar, local).
  if (!res.ok || !data?.access_token) throw new SpotifyError("auth", `refresh: ${res.status}`);
  cached = { token: data.access_token, until: Date.now() + ((data.expires_in ?? 3600) - 60) * 1000 };
  return cached.token;
}

async function call<T>(path: string, init: RequestInit = {}, tries = 3): Promise<T> {
  const token = await accessToken();
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...init.headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (res.status === 429) {
    const body = (await res.json().catch(() => null)) as { error?: { reason?: string }; reason?: string } | null;
    // Cota esgotada: não tentar de novo.
    if ((body?.error?.reason ?? body?.reason) === "QUOTA_EXCEEDED") throw new SpotifyError("quota", "cota esgotada");
    const wait = Number(res.headers.get("retry-after") ?? "1");
    if (tries > 1 && wait <= 5) {
      await new Promise((r) => setTimeout(r, wait * 1000));
      return call(path, init, tries - 1);
    }
    throw new SpotifyError("rate-limit", "muitas chamadas");
  }
  if (res.status === 401) {
    cached = null;
    throw new SpotifyError("auth", "token recusado");
  }
  // 403: conta fora da lista do app, dono sem Premium ou escopo faltando.
  if (res.status === 403) throw new SpotifyError("forbidden", "acesso negado pelo Spotify");
  if (!res.ok) throw new SpotifyError("unavailable", `${path}: ${res.status}`);
  if (res.status === 204) return undefined as T;
  return (await res.json().catch(() => undefined)) as T;
}

/** Até 10 resultados de música para a busca. */
export async function searchTracks(query: string): Promise<SpotifyCandidate[]> {
  const params = new URLSearchParams({ q: query, type: "track", limit: "10" });
  const data = await call<{ tracks?: { items?: { uri: string; name: string; artists: { name: string }[] }[] } }>(`/search?${params}`);
  return (data?.tracks?.items ?? []).map((t) => ({ uri: t.uri, name: t.name, artists: t.artists.map((a) => a.name) }));
}

export async function createPlaylist(name: string, description: string): Promise<{ id: string; url: string }> {
  const data = await call<{ id: string; external_urls?: { spotify?: string } }>("/me/playlists", {
    method: "POST",
    body: JSON.stringify({ name, description, public: true }),
  });
  return { id: data.id, url: data.external_urls?.spotify ?? `https://open.spotify.com/playlist/${data.id}` };
}

export async function updatePlaylistDetails(id: string, name: string, description: string): Promise<void> {
  await call(`/playlists/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify({ name, description }) });
}

/** Troca todas as faixas (até 100 por chamada; o chart tem no máximo 25). */
export async function replacePlaylistItems(id: string, uris: string[]): Promise<void> {
  await call(`/playlists/${encodeURIComponent(id)}/items`, { method: "PUT", body: JSON.stringify({ uris: uris.slice(0, 100) }) });
}
