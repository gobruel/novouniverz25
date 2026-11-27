import { describe, expect, it } from "vitest";
import { rankGroupWeek } from "../chart-engine";
import { buildIndividualRanking, groupPlaysByWeek, individualPoints } from "../weekly-ranking";
import { namesFrom } from "./helpers";

const names = (id: string) => ({ name: id });
const at = (minute: number) => new Date(Date.UTC(2026, 10, 14, 12, minute));

describe("empate no ranking individual (decidido em 27/11/2026)", () => {
  it("mesmos plays, mesma posição: 1º, 2º, 3º, 3º, 3º, 6º", () => {
    const result = buildIndividualRanking([["a", 9], ["b", 7], ["c", 5], ["d", 5], ["e", 5], ["f", 2]], names);
    expect(result.map((e) => [e.itemId, e.position])).toEqual([["a", 1], ["b", 2], ["c", 3], ["d", 3], ["e", 3], ["f", 6]]);
  });

  it("empatados recebem a média dos pontos das posições que ocupam", () => {
    const entries = buildIndividualRanking([["a", 9], ["b", 7], ["c", 5], ["d", 5], ["e", 5], ["f", 2]], names);
    const points = individualPoints(entries);
    expect(points.get("c")).toBe(22); // (23 + 22 + 21) ÷ 3
    expect(points.get("d")).toBe(22);
    expect(points.get("f")).toBe(20);
  });

  it("dois empatados podem dar meio ponto", () => {
    const points = individualPoints(buildIndividualRanking([["a", 3], ["b", 3]], names));
    expect(points.get("a")).toBe(24.5);
    expect(points.get("b")).toBe(24.5);
  });

  it("23 músicas de 1 play da 3ª à 25ª: cada uma recebe 12 e a soma continua 325", () => {
    const counts = [["x", 9], ["y", 4], ...Array.from({ length: 23 }, (_, i) => [`m${i}`, 1])] as [string, number][];
    const points = individualPoints(buildIndividualRanking(counts, names));
    expect(points.get("m0")).toBe(12);
    expect([...points.values()].reduce((s, p) => s + p, 0)).toBe(325);
  });

  it("empate que passa da 25ª: só conta até a 25ª e a soma é 325", () => {
    const counts = [["x", 9], ...Array.from({ length: 40 }, (_, i) => [`m${String(i).padStart(2, "0")}`, 1])] as [string, number][];
    const entries = buildIndividualRanking(counts, names);
    expect(entries).toHaveLength(25);
    expect(entries.slice(1).every((e) => e.position === 2)).toBe(true);
    const points = individualPoints(entries);
    expect(points.get("m00")).toBe(12.5); // média de 24 a 1
    expect([...points.values()].reduce((s, p) => s + p, 0)).toBe(325);
  });

  it("no corte do 25º entram os que chegaram primeiro àquele número de plays", () => {
    // 30 músicas com 2 plays; a que chegou aos 2 plays mais cedo é a z29.
    const counts = Array.from({ length: 30 }, (_, i) => [`z${String(i).padStart(2, "0")}`, { plays: 2, reachedAt: at(59 - i) }] as const);
    const kept = buildIndividualRanking(counts, names).map((e) => e.itemId);
    expect(kept).toHaveLength(25);
    expect(kept).toContain("z29");
    expect(kept).not.toContain("z00"); // chegou por último
    expect(kept).not.toContain("z04");
    expect(kept).toContain("z05");
  });

  it("sem horário (ou mesmo horário), o corte usa nome, artista e ID", () => {
    const counts = Array.from({ length: 27 }, (_, i) => [`n${String(i).padStart(2, "0")}`, 1] as const);
    const kept = buildIndividualRanking(counts, names).map((e) => e.itemId);
    expect(kept).toContain("n24");
    expect(kept).not.toContain("n25");
    const same = Array.from({ length: 27 }, (_, i) => [`n${String(i).padStart(2, "0")}`, { plays: 1, reachedAt: at(0) }] as const);
    expect(buildIndividualRanking(same, names).map((e) => e.itemId)).toEqual(kept);
  });

  it("agrupar por semana guarda quando o item chegou ao total (o último play)", () => {
    const week = groupPlaysByWeek([
      { itemId: "x", playedAt: at(10) },
      { itemId: "x", playedAt: at(30) },
      { itemId: "x", playedAt: at(20) },
    ]).get("2026-11-13")!;
    expect(week.get("x")).toEqual({ plays: 3, reachedAt: at(30) });
  });

  it("o chart do grupo soma os pontos divididos", () => {
    const [top] = rankGroupWeek(
      [
        { userId: "a", entries: buildIndividualRanking([["y", 3], ["z", 3]], names) }, // y 24,5
        { userId: "b", entries: buildIndividualRanking([["y", 5]], names) }, //          y 25
      ],
      namesFrom(),
    );
    expect(top).toMatchObject({ itemId: "y", points: 49.5, plays: 8 });
  });
});
