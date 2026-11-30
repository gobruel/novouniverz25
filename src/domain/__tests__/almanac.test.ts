import { describe, expect, it } from "vitest";
import { allKills, biggestDebuts, longestReign, weeksAtTop, weeksOnChart, type AlmanacWeek } from "../almanac";
import type { GroupChartEntry } from "../types";

const e = (itemId: string, position: number, points = 0): GroupChartEntry => ({
  itemId,
  position,
  points,
  plays: 0,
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
      { itemId: "a", value: 3 },
      { itemId: "b", value: 2 },
    ]);
  });

  it("reinado mais longo conta só as semanas seguidas", () => {
    expect(longestReign(w)).toEqual([
      { itemId: "a", value: 2 },
      { itemId: "b", value: 1 },
    ]);
  });

  it("no empate, fica na frente quem chegou antes ao valor", () => {
    expect(longestReign(weeks(["b"], ["a"]))).toEqual([
      { itemId: "b", value: 1 },
      { itemId: "a", value: 1 },
    ]);
  });

  it("mais semanas no chart conta todas as aparições", () => {
    expect(weeksOnChart(w)).toEqual([
      { itemId: "a", value: 5 },
      { itemId: "b", value: 4 },
      { itemId: "c", value: 1 },
    ]);
  });

  it("maiores estreias: posição da estreia, desempate pelos pontos da estreia", () => {
    const list: AlmanacWeek[] = [
      { weekId: "w0", entries: [e("a", 1, 50), e("b", 2, 40)] },
      { weekId: "w1", entries: [e("c", 1, 80), e("a", 2, 70), e("d", 3, 10)] },
      { weekId: "w2", entries: [e("b", 1, 99)] },
    ];
    expect(biggestDebuts(list)).toEqual([
      { itemId: "c", value: 1, points: 80 },
      { itemId: "a", value: 1, points: 50 },
      { itemId: "b", value: 2, points: 40 },
      { itemId: "d", value: 3, points: 10 },
    ]);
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
    expect(kills).toEqual([{ itemId: "ar1", value: 2 }]);
  });

  it("sem semanas, os rankings ficam vazios", () => {
    expect(weeksAtTop([])).toEqual([]);
    expect(biggestDebuts([])).toEqual([]);
  });
});
