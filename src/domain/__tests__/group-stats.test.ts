import { describe, expect, it } from "vitest";
import { GENRES } from "@/data/genres";
import { genreFromTags, genreMix, genreShift, groupMatch, momentArtist, topListeners, type MemberRanking } from "../group-stats";
import type { Category, UserRankingEntry } from "../types";

const e = (itemId: string, position: number, plays: number): UserRankingEntry => ({ itemId, position, plays });
const rank = (artist: UserRankingEntry[], track: UserRankingEntry[] = [], album: UserRankingEntry[] = []): Record<Category, UserRankingEntry[]> => ({ artist, track, album });
const ORDER = GENRES.map((g) => g.id);

describe("Maiores ouvintes", () => {
  it("top 3 por plays; empate pelo nome; sem dados não entra", () => {
    const r = topListeners([
      { userId: "a", name: "Theo", plays: 105 },
      { userId: "b", name: "Solange", plays: 122 },
      { userId: "c", name: "Ana", plays: 105 },
      { userId: "d", name: "Gabriel", plays: 98 },
      { userId: "e", name: "Zé", plays: null },
    ]);
    expect(r.map((x) => x.name)).toEqual(["Solange", "Ana", "Theo"]);
    expect(topListeners([{ userId: "e", name: "Zé", plays: 0 }])).toEqual([]);
  });

  it("Ouvinte do momento: o artista #1, os plays dele e quanto pesou na semana", () => {
    expect(momentArtist([e("b", 2, 25), e("a", 1, 75)])).toEqual({ itemId: "a", plays: 75, share: 75 });
    expect(momentArtist([])).toBeNull();
  });
});

describe("Match do grupo", () => {
  it("média dos pares de quem tem dados; itens que todos ouviram", () => {
    const all: MemberRanking[] = [
      { userId: "a", ranking: rank([e("x", 1, 10), e("y", 2, 5)]) },
      { userId: "b", ranking: rank([e("x", 1, 20)]) },
      { userId: "c", ranking: rank([e("x", 3, 1), e("y", 1, 9)]) },
      { userId: "d", ranking: rank([]) },
    ];
    const m = groupMatch(all, 2)!;
    // Top 2 (fórmula de 29/11): a-b têm x → (10+20)÷(15+20) nos artistas, 0 nas outras → 29; a-c têm y → (5+9)÷(15+9) → 19; b-c nada → 0.
    expect(m.members).toEqual(["a", "b", "c"]);
    expect(m.pairs).toEqual([
      { a: "a", b: "b", percent: 29 },
      { a: "a", b: "c", percent: 19 },
      { a: "b", b: "c", percent: 0 },
    ]);
    expect(m.percent).toBe(16);
    expect(m.common.artist).toEqual([]);
  });

  it("menos de 2 pessoas com dados: sem Match", () => {
    expect(groupMatch([{ userId: "a", ranking: rank([e("x", 1, 1)]) }, { userId: "b", ranking: rank([]) }])).toBeNull();
  });

  it("itens que todos ouviram, com mais plays somados primeiro", () => {
    const m = groupMatch([
      { userId: "a", ranking: rank([e("x", 1, 1), e("y", 2, 9)]) },
      { userId: "b", ranking: rank([e("x", 1, 2), e("y", 2, 9)]) },
    ])!;
    expect(m.common.artist).toEqual(["y", "x"]);
  });
});

describe("Mix de gêneros", () => {
  it("a primeira tag da lista define o gênero; o resto é ignorado", () => {
    expect(genreFromTags(["seen live", "Hip Hop", "pop"], GENRES)).toBe("hip-hop");
    expect(genreFromTags(["female vocalists", "funk"], GENRES)).toBeNull();
    expect(genreFromTags(["MPB"], GENRES)).toBe("mpb");
    expect(genreFromTags(["indie pop", "pop"], GENRES)).toBe("indie");
  });

  it("conta por gênero, do maior para o menor; sem gênero não conta", () => {
    expect(genreMix(["pop", "rock", "pop", null, undefined, "hip-hop"], ORDER)).toEqual([
      { genre: "pop", count: 2 },
      { genre: "rock", count: 1 },
      { genre: "hip-hop", count: 1 },
    ]);
  });

  it("frase: quanto a fatia do gênero #1 mudou desde a semana anterior", () => {
    const now = genreMix(["pop", "pop", "pop", "rock"], ORDER); // Pop 75%
    const before = genreMix(["pop", "rock"], ORDER); // Pop 50%
    expect(genreShift(now, before)).toEqual({ genre: "pop", delta: 25 });
    expect(genreShift(now, null)).toEqual({ genre: "pop", delta: null });
    expect(genreShift([], null)).toBeNull();
  });
});
