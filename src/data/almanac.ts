/**
 * Almanaque do grupo a partir dos charts semanais fechados já carregados
 * (regra pura em domain/almanac). Aqui só se junta e se formata.
 */
import { allKills, biggestDebuts, longestReign, weeksAtTop, weeksOnChart, type AlmanacRecordId, type AlmanacWeek } from "@/domain/almanac";
import { visibleEntries } from "@/domain/chart-view";
import { mainArtistName, nameKey } from "@/domain/item-identity";
import type { Category, Group, MusicItem } from "@/domain/types";
import { getGroupWeekChart, getItem, listWeeksForGroup } from "./repository";

export interface AlmanacRecordInfo {
  id: AlmanacRecordId;
  title: string;
  /** O que o número mede. */
  measures: string;
  /** Rótulo curto embaixo do número. */
  unit: string;
  /** All Kill junta as três categorias: o seletor fica desativado. */
  allCategories?: boolean;
}

export const ALMANAC_RECORDS: AlmanacRecordInfo[] = [
  { id: "semanas-no-topo", title: "Semanas no topo", measures: "Total de semanas em #1.", unit: "semanas" },
  { id: "reinado", title: "Reinado mais longo", measures: "Mais semanas seguidas em #1.", unit: "seguidas" },
  { id: "estreias", title: "Maiores estreias", measures: "Melhor posição na semana de estreia (desempate pelos pontos).", unit: "estreia" },
  { id: "all-kill", title: "All Kill", measures: "Semanas com o artista #1 e também a música #1 e o álbum #1 dele.", unit: "semanas", allCategories: true },
  { id: "semanas-no-chart", title: "Mais semanas no chart", measures: "Total de semanas no chart.", unit: "semanas" },
];

export interface AlmanacViewRow {
  item: MusicItem;
  /** Número exibido ("#1" nas estreias). */
  value: string;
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

export function readAlmanac(group: Group, record: AlmanacRecordId, category: Category): AlmanacResult {
  let ranked: { itemId: string; value: string }[];
  if (record === "all-kill") {
    const byCat = { artist: closedWeeks(group, "artist"), track: closedWeeks(group, "track"), album: closedWeeks(group, "album") };
    if (byCat.artist.length === 0) return { status: "no-history" };
    const track = new Map(byCat.track.map((w) => [w.weekId, w.entries]));
    const album = new Map(byCat.album.map((w) => [w.weekId, w.entries]));
    const weeks = byCat.artist.map((w) => ({ weekId: w.weekId, artist: w.entries, track: track.get(w.weekId) ?? [], album: album.get(w.weekId) ?? [] }));
    ranked = allKills(weeks, artistKeyOf).map((r) => ({ itemId: r.itemId, value: String(r.value) }));
  } else {
    const weeks = closedWeeks(group, category);
    if (weeks.length === 0) return { status: "no-history" };
    const fn = { "semanas-no-topo": weeksAtTop, reinado: longestReign, "semanas-no-chart": weeksOnChart }[record as Exclude<AlmanacRecordId, "all-kill" | "estreias">];
    ranked =
      record === "estreias"
        ? biggestDebuts(weeks).map((r) => ({ itemId: r.itemId, value: `#${r.value}` }))
        : fn(weeks).map((r) => ({ itemId: r.itemId, value: String(r.value) }));
  }
  const rows: AlmanacViewRow[] = [];
  for (const r of ranked) {
    const item = getItem(r.itemId);
    if (item) rows.push({ item, value: r.value });
  }
  return { status: "ok", rows };
}
