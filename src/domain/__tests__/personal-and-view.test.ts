import { describe, expect, it } from "vitest";
import { chartRunCells, debutOf, visibleEntries, weeksInTop } from "../chart-view";
import { buildPersonalWeekChart } from "../personal-chart";
import type { GroupChartEntry } from "../types";
import { ranking } from "./helpers";

describe("chart pessoal (mesmo histórico do grupo, sem pontos)", () => {
  const weeks = [ranking([["x", 9], ["y", 5]]), null, ranking([["y", 9], ["x", 5], ["z", 1]])];

  it("semana sem dados conta como fora do chart e o item volta como RE", () => {
    const { entries, stats } = buildPersonalWeekChart(weeks, 2);
    expect(entries.map((e) => [e.itemId, e.movement, e.chartRun])).toEqual([
      ["y", "re-entry", [2, null, 1]],
      ["x", "re-entry", [1, null, 2]],
      ["z", "new", [3]],
    ]);
    expect(stats).toEqual({ debuts: 1, climbers: 0, dropouts: 0, totalPlays: 15 });
    expect(entries[0]).not.toHaveProperty("points");
  });
});

describe("exibição do chart", () => {
  const entry = (chartRun: (number | null)[], peak: number) =>
    ({ itemId: "x", position: chartRun.at(-1)!, plays: 1, movement: "same", peak, weeksOnChart: 0, chartRun, points: 0, listeners: [] }) as GroupChartEntry;

  it("Chart Run: semanas fora seguidas viram uma célula só (5, 2, 2x, 1, -, 25, 24)", () => {
    const cells = chartRunCells(entry([5, 2, null, null, 1, null, 25, 24], 1), 7);
    expect(cells.map((c) => (c.position === null ? (c.outWeeks > 1 ? `${c.outWeeks}x` : "-") : String(c.position)))).toEqual([
      "5", "2", "2x", "1", "-", "25", "24",
    ]);
    expect(cells.at(-1)!.kind).toBe("current");
    expect(cells[3].kind).toBe("peak-one");
  });

  it("estreia e semanas no Top N", () => {
    const e = entry([12, null, 3, 1], 1);
    expect(debutOf(e, 9)).toEqual({ weekIndex: 6, position: 12 });
    expect(weeksInTop(e.chartRun, 10)).toBe(2);
    expect(weeksInTop(e.chartRun, 1)).toBe(1);
  });

  it("o chart exibe só o Top N do grupo", () => {
    const list = [1, 2, 11].map((position) => ({ ...entry([position], position), position }));
    expect(visibleEntries(list, 10).map((e) => e.position)).toEqual([1, 2]);
  });
});
