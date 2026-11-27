/**
 * O motor aplicado à fixture (prioridades.md › Fixture inicial recomendada).
 * Confere os casos que a fixture foi montada para cobrir.
 */
import { describe, expect, it } from "vitest";
import { countsFromWeekStart } from "@/domain/chart-engine";
import { fixtureScrobbleSource } from "../fixture-scrobble-source";
import { getGroup, getGroupWeekChart } from "../repository";

const chart = (groupId: string, weekId: string, category: "artist" | "track" | "album" = "artist") => {
  const c = getGroupWeekChart(groupId, weekId, category);
  if (!c) throw new Error(`sem chart ${groupId} ${weekId} ${category}`);
  return c;
};
const entry = (c: ReturnType<typeof chart>, itemId: string) => c.entries.find((e) => e.itemId === itemId);

describe("Univerzais (iniciado, Top 10)", () => {
  it("o chart vem do motor, não da fixture provisória", () => {
    expect(chart("g-univerzais", "w-2026-10-16").provisional).toBe(false);
  });

  it("16/10: Madonna em 1º com 63 pontos (Gabriel 25 + conta removida 22 + Solange 16)", () => {
    const c = chart("g-univerzais", "w-2026-10-16");
    expect(c.entries[0]).toMatchObject({ itemId: "a-madonna", position: 1, points: 63, plays: 86, movement: "new" });
    expect(c.entries).toHaveLength(10);
  });

  it("empate em pontos resolvido por plays (Ariana 49 plays × Chappell 43, ambas com 43 pontos)", () => {
    const c = chart("g-univerzais", "w-2026-10-16");
    expect(entry(c, "a-ariana")).toMatchObject({ position: 3, points: 43, plays: 49 });
    expect(entry(c, "a-chappell")).toMatchObject({ position: 4, points: 43, plays: 43 });
  });

  it("Tems ficou em 26º no Gabriel e não conta (nem tem ouvintes do Gabriel)", () => {
    const c = chart("g-univerzais", "w-2026-10-16");
    expect(entry(c, "a-tems")).toBeUndefined();
  });

  it("Beyoncé volta depois de sair (RE) e o Chart Run mostra a semana fora", () => {
    const c = chart("g-univerzais", "w-2026-10-30");
    expect(entry(c, "a-beyonce")).toMatchObject({ movement: "re-entry", chartRun: [5, null, 8], peak: 5, weeksOnChart: 2 });
  });

  it("Theo entrou em 02/11 e só conta a partir de 06/11", () => {
    const group = getGroup("g-univerzais")!;
    const theo = group.memberships.find((m) => m.userId === "u-theo")!;
    expect(countsFromWeekStart(group, theo)).toBe("2026-11-06");
    // Em 30/10 Theo tinha Beyoncé em 1º (80 plays), mas não conta.
    expect(entry(chart("g-univerzais", "w-2026-10-30"), "a-beyonce")!.listeners.map((l) => l.userId)).not.toContain("u-theo");
    expect(entry(chart("g-univerzais", "w-2026-11-06"), "a-beyonce")).toMatchObject({ position: 1, points: 70 });
  });

  it("13/11: a busca do Theo falhou, ele fecha com 0 pontos e aparece como indisponível", () => {
    const c = chart("g-univerzais", "w-2026-11-13");
    expect(c.unavailableUserIds).toEqual(["u-theo"]);
    expect(c.entries.every((e) => e.listeners.every((l) => l.userId !== "u-theo"))).toBe(true);
  });

  it("Rafa saiu em 08/11 (no meio da semana de 06/11): conta até 30/10 e não conta em 06/11", () => {
    expect(entry(chart("g-univerzais", "w-2026-10-30"), "a-lesserafim")!.listeners.map((l) => l.userId)).toContain("u-rafa");
    const w4 = chart("g-univerzais", "w-2026-11-06");
    expect(w4.entries.some((e) => e.listeners.some((l) => l.userId === "u-rafa"))).toBe(false);
  });

  it("a conta removida continua nas semanas que fecharam antes da saída", () => {
    expect(entry(chart("g-univerzais", "w-2026-10-23"), "a-glee")!.listeners[0].userId).toBe("u-removido");
  });

  it("Solange não ouviu nada em 23/10: só não conta, sem ficar indisponível", () => {
    const c = chart("g-univerzais", "w-2026-10-23");
    expect(c.unavailableUserIds).toEqual([]);
    expect(c.entries.some((e) => e.listeners.some((l) => l.userId === "u-solange"))).toBe(false);
  });

  it("estatísticas da semana de 13/11", () => {
    expect(chart("g-univerzais", "w-2026-11-13").stats).toEqual({ debuts: 1, climbers: 5, dropouts: 1, totalPlays: 380 });
  });
});

describe("Clube da Madrugada (rascunho, Top 25)", () => {
  it("todos os membros contam desde a data inicial, inclusive quem entrou depois dela", () => {
    const c = chart("g-madrugada", "w-2026-10-30");
    const listeners = new Set(c.entries.flatMap((e) => e.listeners.map((l) => l.userId)));
    expect([...listeners].sort()).toEqual(["u-gabriel", "u-solange"]); // Lia não tem Last.fm
    expect(c.entries.length).toBeLessThanOrEqual(25);
  });

  it("Lia sem Last.fm não fica como indisponível", () => {
    expect(chart("g-madrugada", "w-2026-10-30").unavailableUserIds).toEqual([]);
  });
});

describe("fonte fictícia", () => {
  it("entrega o ranking guardado e a falha de sincronização", async () => {
    const ok = await fixtureScrobbleSource.fetchWeeklyRanking("u-gabriel", "w-2026-10-16", "artist");
    expect(ok.status === "ok" && ok.entries.length).toBe(25);
    const failed = await fixtureScrobbleSource.fetchWeeklyRanking("u-theo", "w-2026-11-13", "artist");
    expect(failed.status).toBe("failed");
    const empty = await fixtureScrobbleSource.fetchWeeklyRanking("u-lia", "w-2026-10-16", "artist");
    expect(empty).toEqual({ status: "ok", entries: [] });
  });
});
