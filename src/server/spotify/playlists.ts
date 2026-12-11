/**
 * Playlists no Spotify (08/12/2026), criadas pela conta do app: grupo e perfil renovam
 * com a semana mais recente; o especial é criado uma vez. A lista de músicas vem da
 * tela (o chart que a pessoa está vendo); o servidor confere quem pede, a semana e se
 * as músicas existem no catálogo, e monta o nome e a descrição pelo banco.
 */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  groupWeekNumber,
  personalPlaylistDescription,
  personalPlaylistTitle,
  pickTrack,
  playlistDescription,
  specialPlaylistDescription,
  specialPlaylistTitle,
  trackSearchQuery,
} from "@/domain/spotify-playlist";
import { createPlaylist, replacePlaylistItems, searchTracks, updatePlaylistDetails } from "./client";

/** Música não achada: nova busca só depois disto. */
const RETRY_MISSING_MS = 7 * 86_400_000;
/** Maior chart (grupo de 25 ou ranking pessoal). */
const MAX_TRACKS = 25;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const WEEK = /^\d{4}-\d{2}-\d{2}$/;
const PERIOD = /^[a-z0-9-]{1,40}$/;

export type PlaylistRequest =
  | { kind: "grupo"; groupId: string; weekId: string; itemIds: string[] }
  | { kind: "perfil"; userId: string; weekId: string; weekNumber: number; itemIds: string[] }
  | { kind: "especial"; groupId: string; periodId: string; name: string; range: string; itemIds: string[] };

export interface PlaylistResult {
  url: string;
  trackCount: number;
  foundCount: number;
  missing: { name: string; artist: string | null }[];
}

export class PlaylistRequestError extends Error {
  constructor(public code: "invalid" | "forbidden" | "not-found") {
    super(code);
  }
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, max) : "");

/** Lê e confere o corpo do pedido (formato); permissões em `buildPlaylist`. */
export function parsePlaylistRequest(body: unknown): PlaylistRequest | null {
  const b = (body ?? {}) as Record<string, unknown>;
  const itemIds = Array.isArray(b.itemIds) ? b.itemIds.filter((x): x is string => typeof x === "string" && UUID.test(x)) : [];
  if (!itemIds.length || itemIds.length > MAX_TRACKS || itemIds.length !== (b.itemIds as unknown[]).length) return null;
  if (b.kind === "grupo" && typeof b.groupId === "string" && UUID.test(b.groupId) && typeof b.weekId === "string" && WEEK.test(b.weekId)) {
    return { kind: "grupo", groupId: b.groupId, weekId: b.weekId, itemIds };
  }
  if (b.kind === "perfil" && typeof b.userId === "string" && UUID.test(b.userId) && typeof b.weekId === "string" && WEEK.test(b.weekId)) {
    // Número da semana da pessoa: só aparece no título da própria playlist; vem da tela.
    const weekNumber = Number.isInteger(b.weekNumber) && (b.weekNumber as number) >= 1 && (b.weekNumber as number) <= 9999 ? (b.weekNumber as number) : null;
    if (weekNumber) return { kind: "perfil", userId: b.userId, weekId: b.weekId, weekNumber, itemIds };
  }
  if (b.kind === "especial" && typeof b.groupId === "string" && UUID.test(b.groupId) && typeof b.periodId === "string" && PERIOD.test(b.periodId)) {
    const name = text(b.name, 40);
    const range = text(b.range, 40);
    if (name && range) return { kind: "especial", groupId: b.groupId, periodId: b.periodId, name, range, itemIds };
  }
  return null;
}

type Plan = { key: string; version: string; title: string; description: string; itemIds: string[] };

async function isActiveMember(admin: SupabaseClient, groupId: string, userId: string) {
  const { data } = await admin.from("group_members").select("id").eq("group_id", groupId).eq("user_id", userId).is("left_at", null).maybeSingle();
  return Boolean(data);
}

async function memberNames(admin: SupabaseClient, groupId: string): Promise<string[]> {
  const { data } = await admin.from("group_members").select("profiles(display_name)").eq("group_id", groupId).is("left_at", null).order("joined_at");
  return (data ?? []).flatMap((m) => {
    const p = (Array.isArray(m.profiles) ? m.profiles[0] : m.profiles) as { display_name: string } | null;
    return p ? [p.display_name] : [];
  });
}

async function isClosedWeek(admin: SupabaseClient, weekId: string) {
  const { data } = await admin.from("weeks").select("id").eq("id", weekId).eq("status", "closed").maybeSingle();
  return Boolean(data);
}

/** Confere permissão e monta nome e descrição. */
async function buildPlaylist(admin: SupabaseClient, userId: string, req: PlaylistRequest): Promise<Plan> {
  if (req.kind === "perfil") {
    // Só a própria pessoa cria a playlist do seu perfil (a playlist é pública no Spotify).
    if (req.userId !== userId) throw new PlaylistRequestError("forbidden");
    if (!(await isClosedWeek(admin, req.weekId))) throw new PlaylistRequestError("invalid");
    const { data: p } = await admin.from("profiles").select("handle").eq("id", userId).maybeSingle();
    if (!p) throw new PlaylistRequestError("not-found");
    return {
      key: `perfil:${userId}`,
      version: req.weekId,
      title: personalPlaylistTitle(req.weekNumber, p.handle, req.itemIds.length),
      description: personalPlaylistDescription(req.weekId, req.itemIds.length, p.handle),
      itemIds: req.itemIds,
    };
  }
  if (!(await isActiveMember(admin, req.groupId, userId))) throw new PlaylistRequestError("forbidden");
  const { data: g } = await admin.from("groups").select("name, start_date, chart_size").eq("id", req.groupId).maybeSingle();
  if (!g) throw new PlaylistRequestError("not-found");
  const names = await memberNames(admin, req.groupId);
  if (req.kind === "grupo") {
    if (req.weekId < g.start_date || !(await isClosedWeek(admin, req.weekId))) throw new PlaylistRequestError("invalid");
    return {
      key: `grupo:${req.groupId}`,
      version: req.weekId,
      title: g.name,
      description: playlistDescription({ weekNumber: groupWeekNumber(g.start_date, req.weekId), weekId: req.weekId, chartSize: g.chart_size, memberNames: names }),
      itemIds: req.itemIds.slice(0, g.chart_size),
    };
  }
  return {
    key: `especial:${req.groupId}:${req.periodId}`,
    version: req.periodId,
    title: specialPlaylistTitle(g.name, req.name),
    description: specialPlaylistDescription(req.range, g.chart_size, names),
    itemIds: req.itemIds.slice(0, g.chart_size),
  };
}

type Row = { playlist_id: string; url: string; version: string | null; track_count: number; found_count: number; missing: PlaylistResult["missing"] };
const toResult = (r: Row): PlaylistResult => ({ url: r.url, trackCount: r.track_count, foundCount: r.found_count, missing: r.missing ?? [] });

/** Um pedido por vez em cada playlist (na mesma instância), para não criar duas. */
const running = new Map<string, Promise<PlaylistResult>>();

export async function ensurePlaylist(admin: SupabaseClient, userId: string, req: PlaylistRequest): Promise<PlaylistResult> {
  const plan = await buildPlaylist(admin, userId, req);
  const current = running.get(plan.key);
  if (current) return current;
  const job = sync(admin, plan).finally(() => running.delete(plan.key));
  running.set(plan.key, job);
  return job;
}

async function sync(admin: SupabaseClient, plan: Plan): Promise<PlaylistResult> {
  const { data: saved } = await admin.from("spotify_playlists").select("playlist_id, url, version, track_count, found_count, missing").eq("key", plan.key).maybeSingle();
  const row = saved as Row | null;
  if (row && row.version === plan.version) return toResult(row);

  // Músicas do catálogo, na ordem pedida (ids que não existem caem fora).
  const { data: items } = await admin.from("items").select("id, name, artist_name").eq("category", "track").in("id", plan.itemIds);
  const byId = new Map((items ?? []).map((i) => [i.id as string, i as { id: string; name: string; artist_name: string | null }]));
  const tracks = plan.itemIds.flatMap((id) => (byId.has(id) ? [{ itemId: id, name: byId.get(id)!.name, artist: byId.get(id)!.artist_name }] : []));
  if (!tracks.length) throw new PlaylistRequestError("invalid");

  const uris = await resolveUris(admin, tracks);
  const found = tracks.flatMap((t) => (uris.get(t.itemId) ? [uris.get(t.itemId)!] : []));
  const missing = tracks.filter((t) => !uris.get(t.itemId)).map((t) => ({ name: t.name, artist: t.artist }));

  let playlistId = row?.playlist_id;
  let url = row?.url;
  if (!playlistId || !url) {
    const created = await createPlaylist(plan.title, plan.description);
    playlistId = created.id;
    url = created.url;
    // Guarda logo, para um erro adiante não criar outra playlist no próximo clique.
    await admin.from("spotify_playlists").upsert({ key: plan.key, playlist_id: playlistId, url, version: null });
  } else {
    await updatePlaylistDetails(playlistId, plan.title, plan.description);
  }
  await replacePlaylistItems(playlistId, found);

  const next: Row = { playlist_id: playlistId, url, version: plan.version, track_count: tracks.length, found_count: found.length, missing };
  await admin.from("spotify_playlists").upsert({ key: plan.key, ...next, updated_at: new Date().toISOString() });
  return toResult(next);
}

/** URI de cada música: do cache; o que falta, pela busca do Spotify (e guarda). */
async function resolveUris(admin: SupabaseClient, tracks: { itemId: string; name: string; artist: string | null }[]) {
  const uris = new Map<string, string | null>();
  const { data: cachedRows } = await admin.from("item_spotify_tracks").select("item_id, uri, searched_at").in("item_id", tracks.map((t) => t.itemId));
  const now = Date.now();
  for (const c of cachedRows ?? []) {
    if (c.uri || now - Date.parse(c.searched_at) < RETRY_MISSING_MS) uris.set(c.item_id, c.uri);
  }
  const learned: { item_id: string; uri: string | null; searched_at: string }[] = [];
  try {
    for (const t of tracks) {
      if (uris.has(t.itemId)) continue;
      const uri = pickTrack(await searchTracks(trackSearchQuery(t.name, t.artist)), t.name, t.artist);
      uris.set(t.itemId, uri);
      learned.push({ item_id: t.itemId, uri, searched_at: new Date().toISOString() });
    }
  } finally {
    // Guarda o que já achou, mesmo se o Spotify parar no meio.
    if (learned.length) await admin.from("item_spotify_tracks").upsert(learned);
  }
  return uris;
}
