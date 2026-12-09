import { describe, expect, it } from "vitest";
import { groupAchievements, holders, type AchievementEntry, type AchievementWeek } from "../achievements";

const e = (itemId: string, position: number, ...listeners: string[]): AchievementEntry => ({ itemId, position, listeners });

function week(n: number, p: Partial<AchievementWeek> = {}): AchievementWeek {
  return { weekId: `w${n}`, artist: [], track: [], album: [], withData: ["a", "b"], genres: {}, plays: {}, ...p };
}
const key = (id: string) => id.split("-")[0];
const get = (r: ReturnType<typeof groupAchievements>, user: string, id: string) => r.find((m) => m.userId === user)!.list.find((p) => p.id === id)!;

describe("conquistas", () => {
  it("Debutou e Primeiro #1 com a semana em que foram ganhas", () => {
    const r = groupAchievements([week(1, { track: [e("t1", 2, "b")] }), week(2, { track: [e("t1", 1, "a", "b")] })], ["a", "b"], key);
    expect(get(r, "b", "debutou").earned).toEqual([{ tier: 1, weekId: "w1" }]);
    expect(get(r, "a", "debutou").tier).toBe(0);
    expect(get(r, "a", "primeiro-1").earned).toEqual([{ tier: 1, weekId: "w2" }]);
  });

  it("#1 Lock conta semanas seguidas do mesmo item em #1", () => {
    const weeks = [1, 2, 3, 4].map((n) => week(n, { artist: [e(n === 3 ? "x" : "y", 1, "a")] }));
    const lock = get(groupAchievements(weeks, ["a"], key), "a", "lock");
    expect(lock.value).toBe(2);
    expect(lock.tier).toBe(1);
    expect(lock.nextGoal).toBe(4);
  });

  it("Perfect All Kill: os três #1 do mesmo artista, todos da pessoa", () => {
    const w = week(1, { artist: [e("s-art", 1, "a")], track: [e("s-trk", 1, "a", "b")], album: [e("s-alb", 1, "a")] });
    const r = groupAchievements([w], ["a", "b"], key);
    expect(get(r, "a", "pak").tier).toBe(1);
    expect(get(r, "b", "pak").tier).toBe(0);
  });

  it("Voz solo e Lançador de tendência", () => {
    const r = groupAchievements([week(1, { track: [e("t", 5, "a")] }), week(2, { track: [e("t", 3, "a", "b")] })], ["a", "b"], key);
    expect(get(r, "a", "voz-solo").value).toBe(1);
    expect(get(r, "a", "tendencia").earned).toEqual([{ tier: 1, weekId: "w2" }]);
    expect(get(r, "b", "tendencia").tier).toBe(0);
  });

  it("Presença usa a maior sequência; Veterano soma as semanas", () => {
    const weeks = [1, 2, 3, 4, 5, 6].map((n) => week(n, { withData: n === 3 ? [] : ["a"] }));
    const r = groupAchievements(weeks, ["a"], key);
    expect(get(r, "a", "presenca").value).toBe(3);
    expect(get(r, "a", "veterano").value).toBe(5);
  });

  it("Eclético conta gêneros distintos; Maratona o maior total semanal", () => {
    const w = week(1, { genres: { a: ["pop", "pop", "rock", null] }, plays: { a: 600 } });
    const r = groupAchievements([w], ["a"], key);
    expect(get(r, "a", "ecletico").value).toBe(2);
    expect(get(r, "a", "maratona").tier).toBe(1);
  });

  it("Feed usa os totais; pontos, ranking e raridade", () => {
    const r = groupAchievements([week(1, { track: [e("t", 1, "b")] })], ["a", "b"], key, { a: { posts: 25, comments: 0, reactionsReceived: 0 } });
    expect(get(r, "a", "puxa-conversa").tier).toBe(2);
    // a: Prata (2). b: Debutou, Primeiro #1 e Voz solo Bronze (1 + 1 + 1).
    expect(r.map((m) => [m.userId, m.points])).toEqual([["b", 3], ["a", 2]]);
    expect(holders(r, "debutou")).toBe(1);
  });
});
