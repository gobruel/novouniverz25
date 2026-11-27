import { describe, expect, it } from "vitest";
import { closingChart, withStoredCharts, type StoredGroupChart } from "../stored-charts";
import type { GroupWeekChart } from "../types";
import { W } from "./helpers";

const computed = (weekId: string, items: string[]): GroupWeekChart => ({
  groupId: "g",
  weekId,
  category: "artist",
  status: "closed",
  provisional: false,
  entries: items.map((itemId, i) => ({ itemId, position: i + 1, points: 25 - i, plays: 5, movement: "new", peak: i + 1, weeksOnChart: 1, chartRun: [i + 1], listeners: [] })),
  stats: { debuts: items.length, climbers: 0, dropouts: 0, totalPlays: 5 * items.length },
  unavailableUserIds: [],
});

const stored = (weekId: string, items: string[], extra: Partial<StoredGroupChart> = {}): StoredGroupChart => ({
  groupId: "g",
  weekId,
  category: "artist",
  entries: items.map((itemId, i) => ({ itemId, position: i + 1, points: 50 - i, plays: 9, movement: "same", peak: 1, weeksOnChart: 3, listeners: [{ userId: "saiu", plays: 9 }] })),
  stats: { debuts: 0, climbers: 0, dropouts: 0, totalPlays: 9 },
  unavailableUserIds: [],
  ...extra,
});

describe("charts gravados (grupo iniciado)", () => {
  it("o gravado vale mais que o calculado, inclusive os ouvintes que o navegador não vê", () => {
    const out = withStoredCharts(W.slice(0, 2), [computed(W[0].id, ["a"]), computed(W[1].id, ["b"])], new Map([[W[1].id, stored(W[1].id, ["a", "b"])]]));
    expect(out[1].entries.map((e) => [e.itemId, e.points, e.listeners.length])).toEqual([
      ["a", 50, 1],
      ["b", 49, 1],
    ]);
    expect(out[0]).toEqual(computed(W[0].id, ["a"]));
  });

  it("o Chart Run do gravado sai das posições das semanas exibidas", () => {
    const s = new Map([
      [W[0].id, stored(W[0].id, ["a"])],
      [W[2].id, stored(W[2].id, ["b", "a"])],
    ]);
    const out = withStoredCharts(W.slice(0, 3), [computed(W[1].id, ["b"])], s);
    const a = out[2].entries.find((e) => e.itemId === "a")!;
    expect(a.chartRun).toEqual([1, null, 2]);
    expect(a.movement).toBe("same"); // como foi congelado
  });

  it("semana em fechamento: chart sem itens, com status 'closing'", () => {
    expect(closingChart("g", W[4].id, "album")).toMatchObject({ status: "closing", entries: [], weekId: W[4].id });
  });
});
