/**
 * Playlist do grupo no Spotify (decidido em 08/12/2026): uma por grupo, criada pela
 * conta do app, renovada com a semana mais recente. Aqui só as regras puras.
 */
import { mainArtistName, nameKey } from "./item-identity";

const DAY_MS = 86_400_000;

/** "2026-11-28" → "28/11"; com ano, "28/11/26". Datas de calendário, sem fuso. */
function dayMonth(iso: string, withYear = false): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return withYear ? `${d}/${m}/${y.slice(2)}` : `${d}/${m}`;
}

function addDays(iso: string, days: number): string {
  return new Date(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Número da semana no grupo: a semana de início é a 1 (as semanas são sextas). */
export function groupWeekNumber(groupStartDate: string, weekId: string): number {
  const diff = Date.parse(`${weekId.slice(0, 10)}T00:00:00Z`) - Date.parse(`${groupStartDate.slice(0, 10)}T00:00:00Z`);
  return Math.floor(diff / (7 * DAY_MS)) + 1;
}

/** "Ana", "Ana e Bia", "Ana, Bia e Gabriel". */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} e ${names.at(-1)}`;
}

export interface PlaylistDescriptionInput {
  weekNumber: number;
  /** Sexta que abre a semana (id da semana). A semana vai até a quinta seguinte. */
  weekId: string;
  chartSize: number;
  memberNames: string[];
}

/** Limite de descrição no Spotify. */
export const SPOTIFY_DESCRIPTION_MAX = 300;

const fit = (text: string) => (text.length <= SPOTIFY_DESCRIPTION_MAX ? text : `${text.slice(0, SPOTIFY_DESCRIPTION_MAX - 1)}…`);

/** "28/11 – 04/12/26" para a semana que começa na sexta `weekId`. */
export function weekRangeLabel(weekId: string): string {
  return `${dayMonth(weekId)} – ${dayMonth(addDays(weekId, 6), true)}`;
}

/*
 * [REVISAR] Títulos e descrições das playlists (grupo, perfil e especial) foram propostos
 * em 08/12/2026 e serão revistos pelo Gabriel com o site funcionando.
 */

/** Grupo: "Semana 5 / 28/11 – 04/12/26 / O top 10 de Ana, Bia e Gabriel" (cortada no limite do Spotify). */
export function playlistDescription({ weekNumber, weekId, chartSize, memberNames }: PlaylistDescriptionInput): string {
  const who = memberNames.length ? ` de ${joinNames(memberNames)}` : "";
  return fit(`Semana ${weekNumber} / ${weekRangeLabel(weekId)} / O top ${chartSize}${who}`);
}

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** "2026-11-28" → "28/nov". */
function dayMonthName(iso: string): string {
  const [, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${MONTHS[Number(m) - 1]}`;
}

/** Perfil (decidido em 11/12/2026): "#5 · @ana — TOP 25". */
export function personalPlaylistTitle(weekNumber: number, handle: string, trackCount: number): string {
  return `#${weekNumber} · @${handle} — TOP ${trackCount}`.slice(0, 100);
}

/** Perfil (decidido em 11/12/2026): "O TOP 25 semanal com as músicas mais ouvidas por @ana no UNIVER25 — 27/nov a 03/dez." */
export function personalPlaylistDescription(weekId: string, trackCount: number, handle: string): string {
  return fit(`O TOP ${trackCount} semanal com as músicas mais ouvidas por @${handle} no UNIVER25 — ${dayMonthName(weekId)} a ${dayMonthName(addDays(weekId, 6))}.`);
}

/** Especial: título "Grupo – Novembro 2026"; "01/11 – 30/11/26 / O top 10 de Ana e Bia". */
export function specialPlaylistTitle(groupName: string, specialName: string): string {
  return `${groupName} – ${specialName}`.slice(0, 100);
}

export function specialPlaylistDescription(range: string, chartSize: number, memberNames: string[]): string {
  const who = memberNames.length ? ` de ${joinNames(memberNames)}` : "";
  return fit(`${range} / O top ${chartSize}${who}`);
}

/** Busca no Spotify: só música, com o artista principal. Aspas atrapalham nomes com aspas. */
export function trackSearchQuery(name: string, artistName?: string | null): string {
  const clean = (s: string) => s.replace(/["]/g, " ").replace(/\s+/g, " ").trim();
  const artist = artistName ? clean(mainArtistName(artistName)) : "";
  return artist ? `track:${clean(name)} artist:${artist}` : `track:${clean(name)}`;
}

export interface SpotifyCandidate {
  uri: string;
  name: string;
  artists: string[];
}

/**
 * Escolhe o resultado da busca: o primeiro cujo artista bate (pelo nome normalizado);
 * sem artista igual, nenhum (melhor faltar do que pôr a música errada).
 */
export function pickTrack(candidates: SpotifyCandidate[], name: string, artistName?: string | null): string | null {
  if (!artistName) return candidates[0]?.uri ?? null;
  const wanted = nameKey(mainArtistName(artistName));
  const byArtist = candidates.filter((c) => c.artists.some((a) => nameKey(a) === wanted));
  if (!byArtist.length) return null;
  const sameName = byArtist.find((c) => nameKey(c.name) === nameKey(name));
  return (sameName ?? byArtist[0]).uri;
}
