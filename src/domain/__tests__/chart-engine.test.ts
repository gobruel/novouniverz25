import { describe, expect, it } from "vitest";
import { buildGroupCharts, countingMemberIds, countsFromWeekStart, rankGroupWeek } from "../chart-engine";
import type { Group, MusicItem, UserRankingEntry, Week } from "../types";
import { pointsForPosition } from "../weekly-ranking";
import { W, group, member, namesFrom, ranking } from "./helpers";

type Data = Record<string, Record<string, UserRankingEntry[]>>; // weekId → userId → ranking

function charts(g: Group, weeks: Week[], data: Data, opts: { failed?: [string, string][]; items?: Partial<MusicItem>[] } = {}) {
  return buildGroupCharts({
    group: g,
    weeks,
    category: "artist",
    rankingOf: (userId, weekId) => data[weekId]?.[userId],
    syncFailed: (userId, weekId) => (opts.failed ?? []).some(([u, w]) => u === userId && w === weekId),
    names: namesFrom(opts.items),
  });
}

const ids = (entries: { itemId: string }[]) => entries.map((e) => e.itemId);

describe("pontos", () => {
  it("1º vale 25, 2º vale 24 … 25º vale 1, fora do top 25 vale 0", () => {
    expect(pointsForPosition(1)).toBe(25);
    expect(pointsForPosition(2)).toBe(24);
    expect(pointsForPosition(25)).toBe(1);
    expect(pointsForPosition(26)).toBe(0);
    expect(pointsForPosition(0)).toBe(0);
  });

  it("soma os pontos de todos os membros; quem não tem o item dá 0", () => {
    const result = rankGroupWeek(
      [
        { userId: "a", entries: ranking([["x", 10], ["y", 8]]) }, // x 25, y 24
        { userId: "b", entries: ranking([["y", 5]]) }, //            y 25
      ],
      namesFrom(),
    );
    expect(result.map((r) => [r.itemId, r.position, r.points, r.plays])).toEqual([
      ["y", 1, 49, 13],
      ["x", 2, 25, 10],
    ]);
  });

  it("ouvintes: só quem tem o item no top 25, por plays decrescentes", () => {
    const [y] = rankGroupWeek(
      [
        { userId: "a", entries: ranking([["y", 3]]) },
        { userId: "b", entries: ranking([["y", 9]]) },
      ],
      namesFrom(),
    );
    expect(y.listeners).toEqual([
      { userId: "b", plays: 9 },
      { userId: "a", plays: 3 },
    ]);
  });
});

describe("empate", () => {
  it("pontos iguais: vence quem tem mais plays", () => {
    const result = rankGroupWeek(
      [
        { userId: "a", entries: ranking([["x", 10], ["y", 30]]) },
        { userId: "b", entries: ranking([["y", 1], ["x", 2]]) },
      ],
      namesFrom(),
    );
    // x e y somam 49 pontos; y tem 31 plays, x tem 12.
    expect(result.map((r) => [r.itemId, r.points, r.plays])).toEqual([
      ["y", 49, 31],
      ["x", 49, 12],
    ]);
  });

  it("pontos e plays iguais: ordem alfabética do nome normalizado (sem acento e maiúsculas)", () => {
    const items = [
      { id: "i1", name: "Zé" },
      { id: "i2", name: "Ábaco" },
      { id: "i3", name: "beto" },
    ];
    const result = rankGroupWeek(
      [
        { userId: "a", entries: ranking([["i1", 5]]) },
        { userId: "b", entries: ranking([["i2", 5]]) },
        { userId: "c", entries: ranking([["i3", 5]]) },
      ],
      namesFrom(items),
    );
    expect(ids(result)).toEqual(["i2", "i3", "i1"]);
  });

  it("mesmo nome normalizado: decide o artista e, por fim, o ID interno", () => {
    const items = [
      { id: "t-2", name: "Intro", artistName: "Zara" },
      { id: "t-1", name: "INTRO", artistName: "Abba" },
      { id: "t-4", name: "Intro!", artistName: "Abba" },
    ];
    const result = rankGroupWeek(
      [
        { userId: "a", entries: ranking([["t-2", 5]]) },
        { userId: "b", entries: ranking([["t-4", 5]]) },
        { userId: "c", entries: ranking([["t-1", 5]]) },
      ],
      namesFrom(items),
    );
    expect(ids(result)).toEqual(["t-1", "t-4", "t-2"]);
  });

  it("pontos e plays iguais: melhor pico anterior, depois mais semanas, antes do nome (09/12/2026)", () => {
    const prior = (id: string) => ({ a: { peak: 3, weeks: 5 }, b: { peak: 1, weeks: 1 }, c: { peak: 3, weeks: 2 } })[id];
    const result = rankGroupWeek(
      ["a", "b", "c", "d"].map((id, i) => ({ userId: `u${i}`, entries: ranking([[id, 5]]) })),
      namesFrom(),
      prior,
    );
    // b: pico 1; a e c: pico 3, a tem mais semanas; d estreia (sem pico) por último.
    expect(ids(result)).toEqual(["b", "a", "c", "d"]);
  });

  it("no histórico do grupo, o item que já esteve no chart vence a estreia empatada", () => {
    const g = group({ memberships: [member("a", { role: "admin" }), member("b")], chartSize: 10 });
    const out = charts(g, W.slice(0, 2), {
      [W[0].id]: { a: ranking([["zz", 5]]), b: [] },
      [W[1].id]: { a: ranking([["zz", 5]]), b: ranking([["aa", 5]]) },
    });
    expect(ids(out[1].entries)).toEqual(["zz", "aa"]);
  });
});

describe("item fora do top 25", () => {
  it("posição 26 ou além não conta nos pontos, nos plays nem nos ouvintes", () => {
    const long = ranking(Array.from({ length: 25 }, (_, i) => [`top${i + 1}`, 100 - i] as [string, number]));
    const outside: UserRankingEntry = { itemId: "fora", position: 26, plays: 99 };
    const result = rankGroupWeek(
      [
        { userId: "a", entries: [...long, outside] },
        { userId: "b", entries: ranking([["top1", 1]]) },
      ],
      namesFrom(),
    );
    expect(ids(result)).not.toContain("fora");
    expect(result).toHaveLength(25);
    expect(result.every((r) => r.listeners.every((l) => l.userId !== "a" || r.itemId !== "fora"))).toBe(true);
  });
});

describe("movimentos, pico, semanas e Chart Run", () => {
  // Um membro; a posição do grupo é a posição individual dele.
  const g = group({ memberships: [member("a", { role: "admin" })], chartSize: 10 });
  const data: Data = {
    [W[0].id]: { a: ranking([["x", 50], ["y", 40], ["z", 30]]) },
    [W[1].id]: { a: ranking([["y", 50], ["x", 40], ["z", 30]]) },
    [W[2].id]: { a: ranking([["y", 50], ["z", 40]]) },
    [W[3].id]: { a: ranking([["x", 50], ["y", 40], ["z", 30], ["n", 1]]) },
  };
  const [w1, w2, w3, w4] = charts(g, W.slice(0, 4), data);
  const at = (c: typeof w1, id: string) => c.entries.find((e) => e.itemId === id)!;

  it("NEW na primeira aparição", () => {
    expect(w1.entries.every((e) => e.movement === "new")).toBe(true);
    expect(at(w4, "n").movement).toBe("new");
  });

  it("subida e queda, com a diferença de posições", () => {
    expect(at(w2, "y")).toMatchObject({ movement: "up", delta: 1 });
    expect(at(w2, "x")).toMatchObject({ movement: "down", delta: 1 });
  });

  it("estabilidade", () => {
    expect(at(w2, "z")).toMatchObject({ movement: "same" });
    expect(at(w2, "z").delta).toBeUndefined();
  });

  it("RE quando volta depois de sair", () => {
    expect(at(w4, "x").movement).toBe("re-entry");
  });

  it("pico é a melhor posição até a semana exibida", () => {
    expect(at(w3, "y").peak).toBe(1);
    expect(at(w4, "y").peak).toBe(1);
    expect(at(w3, "z").peak).toBe(2);
    expect(at(w4, "x").peak).toBe(1);
  });

  it("semanas no chart contam só as semanas em que esteve", () => {
    expect(at(w4, "x").weeksOnChart).toBe(3);
    expect(at(w4, "z").weeksOnChart).toBe(4);
  });

  it("Chart Run vai da estreia até a semana exibida, com null nas semanas fora", () => {
    expect(at(w4, "x").chartRun).toEqual([1, 2, null, 1]);
    expect(at(w4, "z").chartRun).toEqual([3, 3, 2, 3]);
    expect(at(w4, "n").chartRun).toEqual([4]);
  });

  it("estatísticas: estreias, subidas, saídas e plays do ranking exibido", () => {
    expect(w3.stats).toEqual({ debuts: 0, climbers: 1, dropouts: 1, totalPlays: 90 });
    expect(w4.stats).toEqual({ debuts: 1, climbers: 0, dropouts: 0, totalPlays: 121 });
  });
});

describe("Top N exibido", () => {
  it("item fora do Top N está fora do chart: não aparece e volta como RE", () => {
    const g = group({ memberships: [member("a", { role: "admin" })], chartSize: 10 });
    const eleven = (first: string) =>
      ranking([[first, 99], ...Array.from({ length: 10 }, (_, i) => [`f${i}`, 50 - i] as [string, number])]);
    const data: Data = {
      [W[0].id]: { a: ranking([["x", 99]]) },
      // x em 11º: tem pontos, mas está fora do Top 10.
      [W[1].id]: { a: [...eleven("q"), { itemId: "x", position: 12, plays: 1 }].map((e, i) => ({ ...e, position: i + 1 })) },
      [W[2].id]: { a: ranking([["x", 99]]) },
    };
    const [, w2, w3] = charts(g, W.slice(0, 3), data);
    expect(w2.entries).toHaveLength(10);
    expect(ids(w2.entries)).not.toContain("x");
    expect(w2.stats.dropouts).toBe(1);
    const x = w3.entries.find((e) => e.itemId === "x")!;
    expect(x).toMatchObject({ movement: "re-entry", chartRun: [1, null, 1], weeksOnChart: 2 });
  });
});

describe("quem conta em cada semana", () => {
  it("novo membro depois de iniciado conta a partir da próxima semana inteira", () => {
    // Entrou numa segunda (02/11): a próxima sexta é 06/11.
    const g = group({ memberships: [member("a", { role: "admin" }), member("novo", { joinedAt: "2026-11-02T18:45:00-03:00" })] });
    expect(countsFromWeekStart(g, g.memberships[1])).toBe("2026-11-06");
    expect(countingMemberIds(g, W[2])).toEqual(["a"]); // 30/10: a semana em que entrou não conta
    expect(countingMemberIds(g, W[3])).toEqual(["a", "novo"]);
  });

  it("entrar numa sexta depois do início conta só a partir da sexta seguinte (nunca semana parcial)", () => {
    const g = group({ memberships: [member("novo", { joinedAt: "2026-11-06T00:30:00-03:00" })] });
    expect(countsFromWeekStart(g, g.memberships[0])).toBe("2026-11-13");
  });

  it("no rascunho, quem entra conta desde a data inicial (o chart é recalculado)", () => {
    const draft = group({
      status: "draft",
      startedAt: undefined,
      memberships: [member("a", { role: "admin" }), member("tarde", { joinedAt: "2026-11-20T10:00:00-03:00" })],
    });
    expect(countingMemberIds(draft, W[0])).toEqual(["a", "tarde"]);

    const data: Data = { [W[0].id]: { a: ranking([["x", 5]]), tarde: ranking([["y", 9]]) } };
    const before = charts({ ...draft, memberships: [draft.memberships[0]] }, [W[0]], data)[0];
    const after = charts(draft, [W[0]], data)[0];
    expect(ids(before.entries)).toEqual(["x"]);
    expect(ids(after.entries)).toEqual(["y", "x"]);
  });

  it("quem sai no meio da semana não conta nela; as semanas anteriores ficam", () => {
    const g = group({ memberships: [member("a", { role: "admin" }), member("saiu", { leftAt: "2026-10-27T12:00:00-03:00" })] });
    expect(countingMemberIds(g, W[0])).toEqual(["a", "saiu"]);
    expect(countingMemberIds(g, W[1])).toEqual(["a"]); // saiu durante 23/10–29/10
  });

  it("no rascunho também: quem saiu continua nas semanas que fecharam antes da saída", () => {
    const draft = group({
      status: "draft",
      startedAt: undefined,
      memberships: [member("a", { role: "admin" }), member("saiu", { leftAt: "2026-10-27T12:00:00-03:00" })],
    });
    expect(countingMemberIds(draft, W[0])).toEqual(["a", "saiu"]);
    expect(countingMemberIds(draft, W[1])).toEqual(["a"]);
  });

  it("membro com dados indisponíveis: 0 pontos naquela semana e registrado no chart", () => {
    const g = group();
    const data: Data = {
      [W[0].id]: { a: ranking([["x", 5]]), b: ranking([["y", 50]]) },
      [W[1].id]: { a: ranking([["x", 5]]), b: ranking([["y", 50]]) },
    };
    const [w1, w2] = charts(g, W.slice(0, 2), data, { failed: [["b", W[1].id]] });
    expect(w1.unavailableUserIds).toEqual([]);
    expect(ids(w1.entries)).toEqual(["y", "x"]);
    expect(w2.unavailableUserIds).toEqual(["b"]);
    expect(ids(w2.entries)).toEqual(["x"]);
    expect(w2.entries[0].listeners).toEqual([{ userId: "a", plays: 5 }]);
  });

  it("membro sem ranking na semana (não ouviu nada) só não conta, sem ficar indisponível", () => {
    const g = group();
    const [w1] = charts(g, [W[0]], { [W[0].id]: { a: ranking([["x", 5]]), b: [] } });
    expect(w1.unavailableUserIds).toEqual([]);
    expect(ids(w1.entries)).toEqual(["x"]);
  });

  it("semana sem nenhum dado fecha com o chart vazio", () => {
    const [w1] = charts(group(), [W[0]], {});
    expect(w1.entries).toEqual([]);
    expect(w1.stats).toEqual({ debuts: 0, climbers: 0, dropouts: 0, totalPlays: 0 });
  });
});
