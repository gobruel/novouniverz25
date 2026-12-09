import { describe, expect, it } from "vitest";
import {
  aggregatePersonalSpecial,
  aggregateSpecial,
  isPeriodReleased,
  lastThursdayOnOrBefore,
  midYearPeriod,
  monthPeriod,
  specialPeriods,
  weekInPeriod,
  yearEndPeriod,
} from "../special-charts";
import { weekFromFriday } from "../week-calendar";
import type { GroupChartEntry } from "../types";

const entry = (itemId: string, position: number, points: number, plays: number, listeners: [string, number][] = []): GroupChartEntry => ({
  itemId,
  position,
  points,
  plays,
  movement: "same",
  peak: position,
  weeksOnChart: 1,
  chartRun: [position],
  listeners: listeners.map(([userId, p]) => ({ userId, plays: p })),
});

describe("Charts especiais › períodos", () => {
  it("o especial sai na última quinta do período", () => {
    expect(lastThursdayOnOrBefore("2026-12-31")).toBe("2026-12-31");
    expect(monthPeriod(2026, 11).releaseDay).toBe("2026-11-26");
    expect(midYearPeriod(2026).releaseDay).toBe("2026-06-25");
    expect(yearEndPeriod(2027).releaseDay).toBe("2027-12-30");
  });

  it("a semana conta só no período em que fecha (quinta)", () => {
    const virada = weekFromFriday("2027-12-31"); // fecha em 06/01/2028
    expect(weekInPeriod(virada, yearEndPeriod(2027))).toBe(false);
    expect(weekInPeriod(virada, yearEndPeriod(2028))).toBe(true);
    const outNov = weekFromFriday("2026-10-30"); // fecha em 05/11
    expect(weekInPeriod(outNov, monthPeriod(2026, 10))).toBe(false);
    expect(weekInPeriod(outNov, monthPeriod(2026, 11))).toBe(true);
  });

  it("só sai quando a última semana do período fechou", () => {
    const nov = monthPeriod(2026, 11);
    expect(isPeriodReleased(nov, [weekFromFriday("2026-11-13")])).toBe(false);
    expect(isPeriodReleased(nov, [weekFromFriday("2026-11-20")])).toBe(true);
  });

  it("lista do grupo: do primeiro mês até hoje, sem Meio do ano antes do grupo existir", () => {
    const weeks = [weekFromFriday("2026-10-23")];
    expect(specialPeriods(weeks, "2026-10-23", "2026-11-29").map((p) => p.id)).toEqual(["fim-de-ano-2026", "mensal-2026-11", "mensal-2026-10"]);
    expect(specialPeriods(weeks, "2026-10-23", "2027-02-10").map((p) => p.id)).toEqual([
      "fim-de-ano-2027",
      "meio-do-ano-2027",
      "mensal-2027-02",
      "mensal-2027-01",
      "fim-de-ano-2026",
      "mensal-2026-12",
      "mensal-2026-11",
      "mensal-2026-10",
    ]);
  });
});

describe("Charts especiais › soma", () => {
  it("soma pontos e plays das semanas; desempate pelos plays", () => {
    const result = aggregateSpecial([
      [entry("a", 1, 10, 50, [["u1", 30], ["u2", 20]]), entry("b", 2, 8, 40)],
      [entry("b", 1, 10, 60), entry("a", 3, 8, 10, [["u2", 10]]), entry("c", 2, 18, 5)],
    ]);
    expect(result.map((r) => [r.itemId, r.position, r.points, r.plays, r.weeks, r.peak])).toEqual([
      ["b", 1, 18, 100, 2, 1],
      ["a", 2, 18, 60, 2, 1],
      ["c", 3, 18, 5, 1, 2],
    ]);
  });

  it("empate em pontos: mais plays fica na frente; ouvintes somados", () => {
    const result = aggregateSpecial([[entry("x", 1, 5, 9, [["u1", 9]])], [entry("y", 1, 5, 20), entry("x", 2, 0, 1, [["u1", 1]])]]);
    expect(result.map((r) => r.itemId)).toEqual(["y", "x"]);
    expect(result[1].listeners).toEqual([{ userId: "u1", plays: 10 }]);
  });

  it("empate em pontos e plays: pico, depois semanas, depois nome", () => {
    const label: Record<string, string> = { m: "Mar", n: "Lua", o: "Sol", k: "Céu" };
    const result = aggregateSpecial(
      [
        [entry("m", 2, 10, 10), entry("n", 3, 10, 10)],
        [entry("o", 2, 5, 5), entry("k", 3, 5, 5)],
        [entry("o", 2, 5, 5), entry("k", 2, 5, 5)],
      ],
      (id) => ({ name: label[id], artistName: "A" }),
    );
    // m e n: mesmo total, m tem pico 2. o e k: pico 2 e 2 semanas; o nome decide (Céu antes de Sol).
    expect(result.map((r) => r.itemId)).toEqual(["k", "o", "m", "n"]);
  });

  it("sem semanas, sem itens", () => {
    expect(aggregateSpecial([])).toEqual([]);
  });
});

describe("Charts especiais › ranking do membro no período", () => {
  it("soma os plays das semanas e reordena", async () => {
    const { mergeRankings } = await import("../group-stats");
    const merged = mergeRankings([
      [{ itemId: "a", position: 1, plays: 10 }, { itemId: "b", position: 2, plays: 8 }],
      [{ itemId: "b", position: 1, plays: 9 }],
    ]);
    expect(merged).toEqual([
      { itemId: "b", plays: 17, position: 1 },
      { itemId: "a", plays: 10, position: 2 },
    ]);
  });
});

describe("Charts especiais › perfil", () => {
  const r = (itemId: string, position: number, plays: number) => ({ itemId, position, plays });
  it("soma os plays do top 25 de cada semana", () => {
    const out = aggregatePersonalSpecial([[r("a", 1, 10), r("b", 2, 8)], [r("b", 1, 9), r("c", 2, 5)]]);
    expect(out.map((e) => [e.itemId, e.plays, e.weeks, e.peak, e.position])).toEqual([
      ["b", 17, 2, 1, 1],
      ["a", 10, 1, 1, 2],
      ["c", 5, 1, 2, 3],
    ]);
  });
  it("desempate único sem pontos: plays, pico, semanas e nome", () => {
    const out = aggregatePersonalSpecial([[r("x", 3, 5), r("y", 1, 10), r("z", 2, 10)], [r("x", 5, 5)]]);
    expect(out.map((e) => e.itemId)).toEqual(["y", "z", "x"]);
    const label: Record<string, string> = { u: "Zeta", v: "Beta", w: "Alfa" };
    const tied = aggregatePersonalSpecial([[r("w", 2, 4), r("v", 3, 2), r("u", 1, 8)], [r("v", 2, 2)]], (id) => ({ name: label[id], artistName: "A" }));
    // u: 8 plays; v e w: 4 plays e pico 2; v tem 2 semanas
    expect(tied.map((e) => e.itemId)).toEqual(["u", "v", "w"]);
    const byName = aggregatePersonalSpecial([[r("p", 1, 4)], [r("q", 1, 4)]], (id) => ({ name: id === "p" ? "Zebra" : "Abelha", artistName: "A" }));
    expect(byName.map((e) => e.itemId)).toEqual(["q", "p"]);
  });
});
