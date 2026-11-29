import { describe, expect, it } from "vitest";
import { commonItems, extremePairs } from "../social-rules";
import type { Category, UserRankingEntry } from "../types";

const r = (entries: [string, number][]): Record<Category, UserRankingEntry[]> => {
  const list = entries.map(([itemId, plays], i) => ({ itemId, position: i + 1, plays }));
  return { artist: list, track: [], album: [] };
};

describe("Comparar", () => {
  it("itens em comum, com mais plays somados primeiro", () => {
    const c = commonItems(r([["x", 1], ["y", 5], ["z", 9]]), r([["y", 1], ["x", 2], ["w", 50]]));
    expect(c.artist).toEqual(["y", "x"]);
    expect(c.track).toEqual([]);
  });

  it("3 pares mais e 3 menos parecidos, sem repetir", () => {
    const p = [10, 50, 30, 70, 20, 60, 40].map((percent) => ({ percent }));
    const { top, bottom } = extremePairs(p);
    expect(top.map((x) => x.percent)).toEqual([70, 60, 50]);
    expect(bottom.map((x) => x.percent)).toEqual([10, 20, 30]);
    // Com poucos pares, quem já está no topo não aparece embaixo.
    const few = extremePairs([{ percent: 5 }, { percent: 9 }, { percent: 1 }, { percent: 4 }]);
    expect(few.top.map((x) => x.percent)).toEqual([9, 5, 4]);
    expect(few.bottom.map((x) => x.percent)).toEqual([1]);
  });
});
