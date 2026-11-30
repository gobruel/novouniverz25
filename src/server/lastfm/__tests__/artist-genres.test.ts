import { describe, expect, it } from "vitest";
import type { GenreId } from "@/domain/group-stats";
import { artistTopTags, fillArtistGenres, type GenreStore } from "../artist-genres";
import type { LastfmResult } from "../client";

function fakeClient(byArtist: Record<string, LastfmResult<unknown>>) {
  const calls: string[] = [];
  return {
    calls,
    async call<T>(method: string, params: Record<string, string | number> = {}): Promise<LastfmResult<T>> {
      calls.push(`${method}:${params.artist}`);
      return byArtist[String(params.artist)] as LastfmResult<T>;
    },
  };
}
const tags = (...list: [string, number][]) => ({ ok: true as const, data: { toptags: { tag: list.map(([name, count]) => ({ name, count })) } } });

function memoryStore(artists: { id: string; name: string }[]) {
  const saved = new Map<string, [GenreId | null, string[]]>();
  const store: GenreStore = {
    async artistsWithoutGenre(limit) {
      return artists.filter((a) => !saved.has(a.id)).slice(0, limit);
    },
    async saveGenre(id, genre, tags) {
      saved.set(id, [genre, tags]);
    },
  };
  return { store, saved };
}

describe("gênero dos artistas", () => {
  it("lê as tags em ordem de força (uma tag só também vem como objeto)", async () => {
    const c = fakeClient({ IZA: tags(["pop", 50], ["mpb", 100]), Solo: { ok: true, data: { toptags: { tag: { name: "rock", count: 1 } } } } });
    expect(await artistTopTags(c, "IZA")).toEqual({ ok: true, data: ["mpb", "pop"] });
    expect(await artistTopTags(c, "Solo")).toEqual({ ok: true, data: ["rock"] });
  });

  it("grava o gênero (ou null, sem tag da lista); erro temporário fica para a próxima rotina", async () => {
    const c = fakeClient({
      IZA: tags(["seen live", 100], ["mpb", 90]),
      X: tags(["female vocalists", 10]),
      Caiu: { ok: false, error: { kind: "temporary", code: "rede", message: "" } },
      Sumiu: { ok: false, error: { kind: "permanent", code: "6", message: "" } },
    });
    const { store, saved } = memoryStore([
      { id: "1", name: "IZA" },
      { id: "2", name: "X" },
      { id: "3", name: "Caiu" },
      { id: "4", name: "Sumiu" },
    ]);
    expect(await fillArtistGenres({ client: c, store })).toEqual({ found: 1, pending: false });
    expect([...saved]).toEqual([
      ["1", ["mpb", ["seen live", "mpb"]]],
      ["2", [null, ["female vocalists"]]],
      ["4", [null, []]],
    ]);
  });

  it("para no horário", async () => {
    const c = fakeClient({ IZA: tags(["pop", 1]) });
    const { store, saved } = memoryStore([{ id: "1", name: "IZA" }]);
    expect(await fillArtistGenres({ client: c, store, deadline: Date.now() - 1 })).toEqual({ found: 0, pending: false });
    expect(saved.size).toBe(0);
  });

  it("segue em lotes até acabar; um lote só com erro temporário encerra", async () => {
    const names = ["A", "B", "C", "D", "E"];
    const c = fakeClient({ ...Object.fromEntries(names.map((n) => [n, tags(["pop", 1])])), Caiu: { ok: false, error: { kind: "temporary", code: "rede", message: "" } } });
    const { store, saved } = memoryStore([...names.map((n, i) => ({ id: String(i), name: n })), { id: "x", name: "Caiu" }]);
    expect(await fillArtistGenres({ client: c, store, limit: 2 })).toEqual({ found: 5, pending: false });
    expect(saved.size).toBe(5);
    // Caiu foi tentado no lote com E e de novo sozinho; aí o lote veio incompleto e parou (fica para a próxima rotina).
    expect(c.calls.filter((x) => x.endsWith(":Caiu"))).toHaveLength(2);
  });

  it("tempo esgotado depois de avançar: pede outra rodada", async () => {
    const c = fakeClient({ A: tags(["pop", 1]), B: tags(["pop", 1]), C: tags(["pop", 1]) });
    const { store } = memoryStore([{ id: "1", name: "A" }, { id: "2", name: "B" }, { id: "3", name: "C" }]);
    let n = 0;
    const realNow = Date.now;
    Date.now = () => (n++ < 4 ? 0 : 10);
    try {
      expect(await fillArtistGenres({ client: c, store, limit: 1, deadline: 5 })).toEqual({ found: 2, pending: true });
    } finally {
      Date.now = realNow;
    }
  });
});
