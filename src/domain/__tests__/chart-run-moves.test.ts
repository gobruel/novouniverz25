import { describe, expect, it } from "vitest";
import { chartRunMoves, type ChartRunCell } from "../chart-view";

const cell = (weekIndex: number, position: number | null): ChartRunCell => ({
  weekIndex,
  lastWeekIndex: weekIndex,
  position,
  outWeeks: position === null ? 1 : 0,
  kind: position === null ? "out" : "history",
  isPeak: false,
});

describe("Chart Run: movimento de cada semana", () => {
  it("estreia, sobe, mantém e cai", () => {
    expect(chartRunMoves([cell(0, 5), cell(1, 2), cell(2, 2), cell(3, 4)])).toEqual(["debut", "up", "same", "down"]);
  });

  it("depois de uma semana fora, a volta é reentrada", () => {
    expect(chartRunMoves([cell(0, 4), cell(1, 2), cell(2, null), cell(3, 2)])).toEqual(["debut", "up", "out", "re-entry"]);
  });
});
