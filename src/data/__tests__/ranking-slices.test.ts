import { describe, expect, it } from "vitest";
import { draftChartPairs, rankingSlices, splitPairs } from "../ranking-slices";

const closedDates = ["2026-10-23", "2026-10-30", "2026-11-06", "2026-11-13", "2026-11-20"];
const ok = (user_id: string, week_id: string) => ({ user_id, week_id, category: "artist" as const, status: "ok" });

describe("carregamento sob demanda dos rankings", () => {
  it("de todos, só a última semana fechada e a última com dados; da própria pessoa, também as semanas dos outros (Match)", () => {
    const s = rankingSlices({
      me: "eu",
      rankings: [ok("eu", "2026-10-23"), ok("amiga", "2026-10-23"), ok("amiga", "2026-11-06"), ok("parado", "2026-10-30")],
      groups: [],
      members: [],
      closedDates,
      chartHeads: [],
    });
    expect([...(s.get("eu") as Set<string>)].sort()).toEqual(["2026-10-23", "2026-10-30", "2026-11-06", "2026-11-20"]);
    expect([...(s.get("amiga") as Set<string>)].sort()).toEqual(["2026-11-06", "2026-11-20"]);
    expect([...(s.get("parado") as Set<string>)].sort()).toEqual(["2026-10-30", "2026-11-20"]);
  });

  it("grupo em rascunho: fora da leitura inicial (vem depois, quando a tela pede)", () => {
    const s = rankingSlices({
      me: "eu",
      rankings: [],
      groups: [{ id: "g", status: "draft", start_date: "2026-11-06" }],
      members: [{ group_id: "g", user_id: "beto" }],
      closedDates,
      chartHeads: [],
    });
    expect(s.has("beto")).toBe(false);
  });

  it("grupo iniciado: só as semanas sem chart gravado", () => {
    const heads = ["artist", "track", "album"].flatMap((category) =>
      ["2026-10-23", "2026-10-30", "2026-11-06", "2026-11-13"].map((week_id) => ({ group_id: "g", week_id, category: category as "artist" })),
    );
    const s = rankingSlices({
      me: "eu",
      rankings: [],
      groups: [{ id: "g", status: "started", start_date: "2026-10-23" }],
      members: [{ group_id: "g", user_id: "beto" }],
      closedDates,
      chartHeads: heads,
    });
    expect([...(s.get("beto") as Set<string>)]).toEqual(["2026-11-20"]);
  });

  it("chart do rascunho: todos os membros (também quem saiu) desde a data inicial; iniciado: nada", () => {
    const weeks = closedDates.map((d) => ({ id: `w-${d}`, start: `${d}T00:00:00Z` }));
    const group = { status: "draft", startDate: "2026-11-13", memberships: [{ userId: "ana" }, { userId: "beto" }, { userId: "ana" }] };
    expect(draftChartPairs(group, weeks)).toEqual([
      { userId: "ana", weekId: "w-2026-11-13" },
      { userId: "ana", weekId: "w-2026-11-20" },
      { userId: "beto", weekId: "w-2026-11-13" },
      { userId: "beto", weekId: "w-2026-11-20" },
    ]);
    expect(draftChartPairs({ ...group, status: "started" }, weeks)).toEqual([]);
  });

  it("separa o que falta (a tela espera) do que veio do cache (atualiza por trás); semana sem dados não conta", () => {
    const pairs = [
      { userId: "a", weekId: "w1" },
      { userId: "a", weekId: "w2" },
      { userId: "a", weekId: "w3" },
      { userId: "a", weekId: "w4" },
    ];
    const r = splitPairs(pairs, new Set(["a|w1", "a|w2", "a|w3"]), new Set(["a|w2", "a|w3"]), new Set(["a|w3"]));
    expect(r.missing).toEqual([{ userId: "a", weekId: "w1" }]);
    expect(r.stale).toEqual([{ userId: "a", weekId: "w3" }]);
  });
});
