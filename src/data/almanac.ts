/**
 * Almanaque do grupo e do perfil a partir dos charts semanais fechados já carregados
 * (regra pura em domain/almanac). Aqui só se junta e se formata.
 */
import { allKillWeeks, allKills, biggestDebuts, longestReign, weeksAtTop, weeksOnChart, type AlmanacRecordId, type AlmanacRow, type AlmanacEntry, type AlmanacWeek } from "@/domain/almanac";
import { visibleEntries } from "@/domain/chart-view";
import { mainArtistName, nameKey } from "@/domain/item-identity";
import type { Category, Group, MusicItem, Week } from "@/domain/types";
import { formatNumericDay } from "@/lib/format";
import { personalWeeks } from "./personal-chart";
import { getGroupWeekChart, getItem, getUserWeeklyRanking, listWeeksForGroup } from "./repository";

/** De onde vêm as semanas: o chart do grupo ou o ranking pessoal (top 25). */
export interface AlmanacSource {
  weeks: Week[];
  /** Entradas exibidas de uma semana fechada; null se não houver. */
  entries: (weekId: string, category: Category) => AlmanacEntry[] | null;
  /** Tamanho do chart (posições do filtro de estreia). */
  chartSize: number;
}

export function groupAlmanacSource(group: Group): AlmanacSource {
  return {
    weeks: listWeeksForGroup(group),
    chartSize: group.chartSize,
    entries: (weekId, category) => {
      const chart = getGroupWeekChart(group.id, weekId, category);
      return chart?.status === "closed" ? visibleEntries(chart.entries, group.chartSize) : null;
    },
  };
}

/** Almanaque do perfil (decidido em 08/12/2026): os mesmos recordes, sobre o top 25 semanal da pessoa. */
export function personalAlmanacSource(userId: string, chartSize: number): AlmanacSource {
  return {
    weeks: personalWeeks(userId),
    chartSize,
    entries: (weekId, category) => {
      const list = getUserWeeklyRanking(userId, weekId, category)?.entries;
      return list && list.length > 0 ? list : null;
    },
  };
}

export interface AlmanacRecordInfo {
  id: AlmanacRecordId;
  title: string;
  /** O que o número mede. */
  measures: string;
  /** Cabeçalho da coluna do número. */
  valueLabel: string;
  /** Cabeçalho da coluna de detalhe (sem ela, a tabela só mostra o total). */
  detailLabel?: string;
  /** All Kill junta as três categorias: o seletor fica desativado. */
  allCategories?: boolean;
}

export const ALMANAC_RECORDS: AlmanacRecordInfo[] = [
  { id: "semanas-no-topo", title: "Semanas no topo", measures: "Total de semanas em #1.", valueLabel: "Semanas" },
  { id: "reinado", title: "Reinado mais longo", measures: "Mais semanas seguidas em #1 (a partir de 2).", valueLabel: "Seguidas", detailLabel: "Reinado" },
  { id: "estreias", title: "Maiores estreias", measures: "Estreias com mais de 10 plays, pelos plays da semana de estreia (todas ou só uma posição).", valueLabel: "Plays", detailLabel: "Estreia" },
  { id: "all-kill", title: "All Kill", measures: "Semanas com artista, música e álbum do mesmo artista em #1.", valueLabel: "Semanas", detailLabel: "Semanas", allCategories: true },
  { id: "semanas-no-chart", title: "Mais semanas no chart", measures: "Total de semanas no chart.", valueLabel: "Semanas", detailLabel: "Pico" },
];

export interface AlmanacWeekLink {
  weekId: string;
  /** Número da semana no grupo (1 = primeira). */
  number: number;
  /** Início da semana, "03/07/26". */
  date: string;
}

export interface AlmanacViewRow {
  rank: number;
  item: MusicItem;
  value: number;
  /** Texto do detalhe (Mais semanas no chart). */
  detail?: string;
  /** Maiores estreias: posição na semana de estreia. */
  position?: number;
  /** Semanas com link para o chart. Reinado: só a primeira e a última. */
  weeks: AlmanacWeekLink[];
  /** Reinado: as semanas formam um intervalo ("de … a …"). */
  range?: boolean;
}

export type AlmanacResult = { status: "no-history" } | { status: "ok"; rows: AlmanacViewRow[] };

function closedWeeks(source: AlmanacSource, category: Category): AlmanacWeek[] {
  return source.weeks.flatMap((w) => {
    const entries = source.entries(w.id, category);
    return entries ? [{ weekId: w.id, entries }] : [];
  });
}

function artistKeyOf(itemId: string): string | undefined {
  const item = getItem(itemId);
  if (!item) return undefined;
  return nameKey(mainArtistName(item.category === "artist" ? item.name : (item.artistName ?? "")));
}

/** Semana do grupo com número e data, para os links do Almanaque. */
function weekLinker(source: AlmanacSource) {
  const index = new Map(source.weeks.map((w, i) => [w.id, { weekId: w.id, number: i + 1, date: `${formatNumericDay(w.start)} – ${formatNumericDay(w.end)}` }]));
  return (id: string): AlmanacWeekLink[] => {
    const w = index.get(id);
    return w ? [w] : [];
  };
}

export function readAlmanac(source: AlmanacSource, record: AlmanacRecordId, category: Category, debutPosition = 0): AlmanacResult {
  const link = weekLinker(source);
  let ranked: (AlmanacRow & { detail?: string; position?: number })[];
  if (record === "all-kill") {
    const artist = closedWeeks(source, "artist");
    if (artist.length === 0) return { status: "no-history" };
    const track = new Map(closedWeeks(source, "track").map((w) => [w.weekId, w.entries]));
    const album = new Map(closedWeeks(source, "album").map((w) => [w.weekId, w.entries]));
    ranked = allKills(
      artist.map((w) => ({ weekId: w.weekId, artist: w.entries, track: track.get(w.weekId) ?? [], album: album.get(w.weekId) ?? [] })),
      artistKeyOf,
    );
  } else {
    const weeks = closedWeeks(source, category);
    if (weeks.length === 0) return { status: "no-history" };
    if (record === "semanas-no-topo") ranked = weeksAtTop(weeks);
    else if (record === "reinado") ranked = longestReign(weeks);
    else if (record === "estreias") ranked = biggestDebuts(weeks, debutPosition);
    else
      ranked = weeksOnChart(weeks).map((r) => ({
        ...r,
        weekIds: [],
        detail: `#${r.peak}${r.weeksAtPeak > 1 ? ` (×${r.weeksAtPeak})` : ""}`,
      }));
  }
  const rows: AlmanacViewRow[] = [];
  ranked.forEach((r, i) => {
    const item = getItem(r.itemId);
    if (!item) return;
    const ids = record === "reinado" ? [r.weekIds[0], r.weekIds[r.weekIds.length - 1]] : r.weekIds;
    rows.push({ rank: i + 1, item, value: r.value, detail: r.detail, position: r.position, weeks: ids.flatMap(link), range: record === "reinado" });
  });
  return { status: "ok", rows };
}

export interface AllKillWeekRow {
  week: AlmanacWeekLink;
  artist: MusicItem;
  track: MusicItem;
  album: MusicItem;
}

export type AllKillWeeksResult = { status: "no-history" } | { status: "ok"; rows: AllKillWeekRow[] };

/** All Kill por semana, da primeira para a última: o artista, a música e o álbum em #1. */
export function readAllKillWeeks(source: AlmanacSource): AllKillWeeksResult {
  const artist = closedWeeks(source, "artist");
  if (artist.length === 0) return { status: "no-history" };
  const track = new Map(closedWeeks(source, "track").map((w) => [w.weekId, w.entries]));
  const album = new Map(closedWeeks(source, "album").map((w) => [w.weekId, w.entries]));
  const link = weekLinker(source);
  const kills = allKillWeeks(
    artist.map((w) => ({ weekId: w.weekId, artist: w.entries, track: track.get(w.weekId) ?? [], album: album.get(w.weekId) ?? [] })),
    artistKeyOf,
  );
  const rows: AllKillWeekRow[] = [];
  for (const k of kills) {
    const [week] = link(k.weekId);
    const a = getItem(k.artistId);
    const t = getItem(k.trackId);
    const b = getItem(k.albumId);
    if (week && a && t && b) rows.push({ week, artist: a, track: t, album: b });
  }
  return { status: "ok", rows };
}
