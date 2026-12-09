import { describe, expect, it } from "vitest";
import { adjustStartDate, nextFullWeekStart, startsInFuture } from "../group-rules";
import { buildIndividualRanking, groupPlaysByWeek, pointsForPosition, priorStatsFrom, topIndividual, weekStartOfInstant } from "../weekly-ranking";

describe("ajuste da data inicial para sexta-feira", () => {
  // Semana de 13/11/2026 (sexta) a 19/11/2026 (quinta).
  it.each([
    ["2026-11-13", "2026-11-13", false], // sexta mantém
    ["2026-11-14", "2026-11-13", true], // sábado → sexta anterior
    ["2026-11-15", "2026-11-13", true], // domingo → sexta anterior
    ["2026-11-16", "2026-11-13", true], // segunda → sexta anterior
    ["2026-11-17", "2026-11-20", true], // terça → sexta seguinte
    ["2026-11-18", "2026-11-20", true], // quarta → sexta seguinte
    ["2026-11-19", "2026-11-20", true], // quinta → sexta seguinte
  ])("%s vira %s", (chosen, expected, adjusted) => {
    expect(adjustStartDate(chosen)).toEqual({ date: expected, adjusted, clampedToMin: false });
  });

  it("nunca antes da primeira sexta de 2025 (03/01/2025)", () => {
    expect(adjustStartDate("2025-01-04")).toEqual({ date: "2025-01-03", adjusted: true, clampedToMin: false });
    expect(adjustStartDate("2024-12-31")).toEqual({ date: "2025-01-03", adjusted: true, clampedToMin: false }); // terça → 03/01
    expect(adjustStartDate("2024-12-28")).toEqual({ date: "2025-01-03", adjusted: true, clampedToMin: true });
  });

  it("atravessa o fim do mês e do ano", () => {
    expect(adjustStartDate("2026-12-30").date).toBe("2027-01-01");
    expect(adjustStartDate("2027-03-01").date).toBe("2027-02-26");
  });
});

describe("grupo que ainda não começou", () => {
  it("começa amanhã: futuro; começa hoje: não", () => {
    const now = new Date("2026-11-05T12:00:00-03:00");
    expect(startsInFuture("2026-11-06", now)).toBe(true);
    expect(startsInFuture("2026-11-05", now)).toBe(false);
  });
  it("usa o dia de Brasília, não o de UTC", () => {
    // 23h30 de quinta em Brasília já é sexta em UTC: a sexta ainda é futuro.
    expect(startsInFuture("2026-11-06", new Date("2026-11-05T23:30:00-03:00"))).toBe(true);
  });
});

describe("próxima semana inteira", () => {
  it("entrar na segunda conta a partir da sexta seguinte", () => {
    expect(nextFullWeekStart(new Date("2026-11-02T18:45:00-03:00"))).toBe("2026-11-06");
  });
  it("entrar na sexta, mesmo à 00h30, só conta na sexta seguinte", () => {
    expect(nextFullWeekStart(new Date("2026-11-06T00:30:00-03:00"))).toBe("2026-11-13");
  });
  it("usa o horário de Brasília: quinta 23h30 em Brasília já é sexta em UTC", () => {
    expect(nextFullWeekStart(new Date("2026-11-05T23:30:00-03:00"))).toBe("2026-11-06");
  });
});

describe("agrupar por semana (sexta 00h a quinta 23h59, Brasília)", () => {
  it("separa as semanas pela sexta 00h de Brasília", () => {
    const weeks = groupPlaysByWeek([
      { itemId: "x", playedAt: new Date("2026-11-12T23:59:00-03:00") }, // quinta
      { itemId: "x", playedAt: new Date("2026-11-13T00:00:00-03:00") }, // sexta 00h
      { itemId: "x", playedAt: new Date("2026-11-13T02:30:00Z") }, //       quinta 23h30 em Brasília
      { itemId: "y", playedAt: new Date("2026-11-19T23:59:59-03:00") }, // quinta seguinte
    ]);
    expect([...weeks.keys()].sort()).toEqual(["2026-11-06", "2026-11-13"]);
    expect(weeks.get("2026-11-06")!.get("x")).toBe(2);
    expect(weeks.get("2026-11-13")!.get("x")).toBe(1);
    expect(weeks.get("2026-11-13")!.get("y")).toBe(1);
  });

  it("dia da semana do chart", () => {
    expect(weekStartOfInstant(new Date("2026-11-18T12:00:00-03:00"))).toBe("2026-11-13");
  });
});

describe("ranking individual", () => {
  const names = (id: string) => ({ name: id });
  it("ordena por plays e guarda só 25 posições", () => {
    const counts = Array.from({ length: 30 }, (_, i) => [`i${i}`, i + 1] as const);
    const result = buildIndividualRanking(counts, names);
    expect(result).toHaveLength(25);
    expect(result[0]).toEqual({ itemId: "i29", plays: 30, position: 1 });
    expect(result[24]).toEqual({ itemId: "i5", plays: 6, position: 25 });
    expect(result.some((e) => e.itemId === "i4")).toBe(false); // 26º não existe
  });

  it("plays iguais usam o desempate do grupo: nome normalizado, artista, ID", () => {
    const items: Record<string, { name: string; artistName?: string }> = {
      b: { name: "Zé" }, a: { name: "Ábaco" }, c: { name: "Top" }, t2: { name: "Intro", artistName: "Zara" }, t1: { name: "intro", artistName: "Abba" },
    };
    const result = buildIndividualRanking([["b", 3], ["a", 3], ["c", 5], ["t2", 3], ["t1", 3]], (id) => items[id]);
    expect(result.map((e) => e.itemId)).toEqual(["c", "a", "t1", "t2", "b"]);
  });

  it("empate não divide posição nem pontos (decidido em 27/11/2026)", () => {
    const result = buildIndividualRanking([["b", 3], ["a", 3], ["c", 3]], names);
    expect(result.map((e) => [e.itemId, e.position, pointsForPosition(e.position)])).toEqual([
      ["a", 1, 25],
      ["b", 2, 24],
      ["c", 3, 23],
    ]);
  });

  it("plays iguais: melhor pico da pessoa, depois mais semanas, antes do nome (09/12/2026)", () => {
    const prior = priorStatsFrom([
      [{ itemId: "z", position: 2 }, { itemId: "y", position: 5 }, { itemId: "x", position: 5 }],
      [{ itemId: "x", position: 7 }],
    ]);
    // z: pico 2; x e y: pico 5, x tem 2 semanas; w estreia e fica por último.
    const result = buildIndividualRanking([["w", 3], ["x", 3], ["y", 3], ["z", 3]], names, prior);
    expect(result.map((e) => e.itemId)).toEqual(["z", "x", "y", "w"]);
  });

  it("o pico também decide quem entra no corte do 25º", () => {
    const counts = [...Array.from({ length: 24 }, (_, i) => [`top${i}`, 10] as const), ["a", 1] as const, ["b", 1] as const];
    const prior = priorStatsFrom([[{ itemId: "b", position: 3 }]]);
    const result = buildIndividualRanking(counts, names, prior);
    expect(result[24].itemId).toBe("b");
  });

  it("ignora item sem plays", () => {
    expect(buildIndividualRanking([["a", 0]], names)).toEqual([]);
  });

  it("topIndividual descarta posições fora do top 25", () => {
    expect(topIndividual([{ itemId: "a", position: 25, plays: 1 }, { itemId: "b", position: 26, plays: 9 }])).toEqual([
      { itemId: "a", position: 25, plays: 1 },
    ]);
  });
});
