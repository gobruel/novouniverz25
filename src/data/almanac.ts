/**
 * Almanaque do grupo a partir dos charts semanais fechados já carregados
 * (regra pura em domain/almanac). Aqui só se junta e se formata.
 */
import { allKills, biggestDebuts, longestReign, weeksAtTop, weeksOnChart, type AlmanacRecordId, type AlmanacRow, type AlmanacWeek } from "@/domain/almanac";
import { visibleEntries } from "@/domain/chart-view";
import { mainArtistName, nameKey } from "@/domain/item-identity";
import type { Category, Group, MusicItem } from "@/domain/types";
import { getGroupWeekChart, getItem, listWeeksForGroup } from "./repository";

export interface AlmanacRecordInfo {
  id: AlmanacRecordId;
  title: string;
  /** O que o número mede. */
  measures: string;
  /** Cabeçalho da coluna do número. */
  valueLabel: string;
  /** Cabeçalho da coluna de detalhe. */
  detailLabel: string;
  /** All Kill junta as três categorias: o seletor fica desativado. */
  allCategories?: boolean;
}

export const ALMANAC_RECORDS: AlmanacRecordInfo[] = [
  { id: "semanas-no-topo", title: "Semanas no topo", measures: "Total de semanas em #1.", valueLabel: "Semanas", detailLabel: "Semanas em #1" },
  { id: "reinado", title: "Reinado mais longo", measures: "Mais semanas seguidas em #1 (a partir de 2).", valueLabel: "Seguidas", detailLabel: "Reinado" },
  { id: "estreias", title: "Maiores estreias", measures: "Estreias pelos plays da semana de estreia (todas ou só uma posição).", valueLabel: "Plays", detailLabel: "Estreia" },
  { id: "all-kill", title: "All Kill", measures: "Semanas com artista, música e álbum do mesmo artista em #1.", valueLabel: "Semanas", detailLabel: "Semanas", allCategories: true },
  { id: "semanas-no-chart", title: "Mais semanas no chart", measures: "Total de semanas no chart.", valueLabel: "Semanas", detailLabel: "Pico" },
];

export interface AlmanacWeekLink {
  weekId: string;
  /** "S5" = semana 5 do grupo. */
  label: string;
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

function closedWeeks(group: Group, category: Category): AlmanacWeek[] {
  return listWeeksForGroup(group).flatMap((w) => {
    const chart = getGroupWeekChart(group.id, w.id, category);
    return chart?.status === "closed" ? [{ weekId: w.id, entries: visibleEntries(chart.entries, group.chartSize) }] : [];
  });
}

function artistKeyOf(itemId: string): string | undefined {
  const item = getItem(itemId);
  if (!item) return undefined;
  return nameKey(mainArtistName(item.category === "artist" ? item.name : (item.artistName ?? "")));
}

/** Número da semana no grupo (1 = primeira). */

export function readAlmanac(group: Group, record: AlmanacRecordId, category: Category, debutPosition = 0): AlmanacResult {
  const index = new Map(listWeeksForGroup(group).map((w, i) => [w.id, i + 1]));
  const link = (id: string): AlmanacWeekLink[] => {
    const n = index.get(id);
    return n ? [{ weekId: id, label: `S${n}` }] : [];
  };
  let ranked: (AlmanacRow & { detail?: string; position?: number })[];
  if (record === "all-kill") {
    const artist = closedWeeks(group, "artist");
    if (artist.length === 0) return { status: "no-history" };
    const track = new Map(closedWeeks(group, "track").map((w) => [w.weekId, w.entries]));
    const album = new Map(closedWeeks(group, "album").map((w) => [w.weekId, w.entries]));
    ranked = allKills(
      artist.map((w) => ({ weekId: w.weekId, artist: w.entries, track: track.get(w.weekId) ?? [], album: album.get(w.weekId) ?? [] })),
      artistKeyOf,
    );
  } else {
    const weeks = closedWeeks(group, category);
    if (weeks.length === 0) return { status: "no-history" };
    if (record === "semanas-no-topo") ranked = weeksAtTop(weeks);
    else if (record === "reinado") ranked = longestReign(weeks);
    else if (record === "estreias") ranked = biggestDebuts(weeks, debutPosition);
    else
      ranked = weeksOnChart(weeks).map((r) => ({
        ...r,
        weekIds: [],
        detail: `#${r.peak}${r.weeksAtPeak > 1 ? ` (×${r.weeksAtPeak})` : ""}${r.onChart ? " · na semana atual" : ""}`,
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
