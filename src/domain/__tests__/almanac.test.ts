import { describe, expect, it } from "vitest";
import { allKillWeeks, allKills, biggestDebuts, longestReign, weeksAtTop, weeksOnChart, type AlmanacWeek } from "../almanac";
import type { GroupChartEntry } from "../types";

const e = (itemId: string, position: number, plays = 0): GroupChartEntry => ({
  itemId,
  position,
  points: 0,
  plays,
  movement: "same",
  peak: position,
  weeksOnChart: 1,
  chartRun: [position],
  listeners: [],
});

/** Cada semana: itens em ordem de posição. */
const weeks = (...lists: string[][]): AlmanacWeek[] => lists.map((ids, i) => ({ weekId: `w${i}`, entries: ids.map((id, p) => e(id, p + 1)) }));

describe("Almanaque", () => {
  const w = weeks(["a", "b"], ["b", "a"], ["a", "c"], ["a", "b"], ["b", "a"]);

  it("semanas no topo conta todas as semanas em #1", () => {
    expect(weeksAtTop(w)).toEqual([
      { itemId: "a", value: 3, weekIds: ["w0", "w2", "w3"] },
      { itemId: "b", value: 2, weekIds: ["w1", "w4"] },
    ]);
  });

  it("reinado mais longo conta só semanas seguidas, a partir de 2", () => {
    expect(longestReign(w)).toEqual([{ itemId: "a", value: 2, weekIds: ["w2", "w3"] }]);
  });

  it("no empate, fica na frente quem chegou antes ao valor", () => {
    expect(longestReign(weeks(["b"], ["b"], ["a"], ["a"])).map((r) => r.itemId)).toEqual(["b", "a"]);
  });

  it("mais semanas no chart: total, pico e se ainda está no chart", () => {
    expect(weeksOnChart(w).map(({ itemId, value, peak, weeksAtPeak, onChart }) => ({ itemId, value, peak, weeksAtPeak, onChart }))).toEqual([
      { itemId: "a", value: 5, peak: 1, weeksAtPeak: 3, onChart: true },
      { itemId: "b", value: 4, peak: 1, weeksAtPeak: 2, onChart: true },
      { itemId: "c", value: 1, peak: 2, weeksAtPeak: 1, onChart: false },
    ]);
  });

  it("maiores estreias: só quem estreou na posição escolhida com mais de 10 plays, pelos plays da semana", () => {
    const list: AlmanacWeek[] = [
      { weekId: "w0", entries: [e("a", 1, 50), e("b", 2, 40)] },
      { weekId: "w1", entries: [e("c", 1, 80), e("a", 2, 70), e("d", 2, 10)] },
      { weekId: "w2", entries: [e("b", 1, 99)] },
    ];
    expect(biggestDebuts(list)).toEqual([
      { itemId: "c", value: 80, weekIds: ["w1"], position: 1 },
      { itemId: "a", value: 50, weekIds: ["w0"], position: 1 },
    ]);
    expect(biggestDebuts(list, 2).map((r) => r.itemId)).toEqual(["b"]); // "d" estreou com 10 plays: fica de fora
    expect(biggestDebuts(list, 0).map((r) => r.itemId)).toEqual(["c", "a", "b"]);
  });

  it("All Kill exige o mesmo artista em #1 nas três categorias", () => {
    const key: Record<string, string> = { ar1: "x", tr1: "x", al1: "x", ar2: "y", tr2: "y", al2: "z" };
    const kills = allKills(
      [
        { weekId: "w0", artist: [e("ar1", 1)], track: [e("tr1", 1)], album: [e("al1", 1)] },
        { weekId: "w1", artist: [e("ar2", 1)], track: [e("tr2", 1)], album: [e("al2", 1)] },
        { weekId: "w2", artist: [e("ar1", 1)], track: [e("tr1", 1)], album: [] },
        { weekId: "w3", artist: [e("ar1", 1)], track: [e("tr1", 1)], album: [e("al1", 1)] },
      ],
      (id) => key[id],
    );
    expect(kills).toEqual([{ itemId: "ar1", value: 2, weekIds: ["w0", "w3"] }]);
    expect(
      allKillWeeks(
        [
          { weekId: "w0", artist: [e("ar1", 1)], track: [e("tr1", 1)], album: [e("al1", 1)] },
          { weekId: "w1", artist: [e("ar2", 1)], track: [e("tr2", 1)], album: [e("al2", 1)] },
        ],
        (id) => key[id],
      ),
    ).toEqual([{ weekId: "w0", artistId: "ar1", trackId: "tr1", albumId: "al1" }]);
  });

  it("sem semanas, os rankings ficam vazios", () => {
    expect(weeksAtTop([])).toEqual([]);
    expect(biggestDebuts([])).toEqual([]);
  });
});
