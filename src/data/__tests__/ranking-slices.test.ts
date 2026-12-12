import { describe, expect, it } from "vitest";
import { rankingSlices } from "../ranking-slices";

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

  it("grupo em rascunho: todos os membros desde a data inicial", () => {
    const s = rankingSlices({
      me: "eu",
      rankings: [],
      groups: [{ id: "g", status: "draft", start_date: "2026-11-06" }],
      members: [{ group_id: "g", user_id: "beto" }],
      closedDates,
      chartHeads: [],
    });
    expect([...(s.get("beto") as Set<string>)].sort()).toEqual(["2026-11-06", "2026-11-13", "2026-11-20"]);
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
});
