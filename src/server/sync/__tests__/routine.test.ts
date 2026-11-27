import { describe, expect, it } from "vitest";
import type { Category, Group, GroupWeekChart } from "@/domain/types";
import { isPastDeadline, weekEnd, weekToOpen } from "@/domain/week-closing";
import { runRoutine, type RoutineStore, type StoredRanking } from "../routine";

describe("datas do fechamento", () => {
  it("na sexta 00h abre a semana que acabou", () => {
    expect(weekToOpen(new Date("2026-11-27T00:00:00-03:00"))).toBe("2026-11-20");
    expect(weekToOpen(new Date("2026-11-26T23:59:59-03:00"))).toBe("2026-11-13");
  });

  it("prazo: 48 h depois do fim da semana (domingo 00h)", () => {
    expect(weekEnd("2026-11-20").toISOString()).toBe("2026-11-27T03:00:00.000Z");
    expect(isPastDeadline("2026-11-20", new Date("2026-11-28T23:59:00-03:00"))).toBe(false);
    expect(isPastDeadline("2026-11-20", new Date("2026-11-29T00:00:00-03:00"))).toBe(true);
  });
});

/** Banco em memória: 3 pessoas (ana e beto conectados; caio sem Last.fm) num grupo iniciado. */
class MemoryRoutineStore implements RoutineStore {
  weekStatus = new Map<string, "closing" | "closed">();
  connected = new Set(["ana", "beto"]);
  rankings: StoredRanking[] = [];
  charts: { chart: GroupWeekChart; friday: string; members: { userId: string; hadData: boolean }[] }[] = [];
  unavailable: string[] = [];
  queued: string[] = [];
  group: Group = {
    id: "g1",
    name: "Grupo",
    slug: "grupo",
    createdAt: "2026-11-01T10:00:00-03:00",
    startDate: "2026-11-13",
    chartSize: 10,
    policy: "next-full-week",
    status: "started",
    startedAt: "2026-11-01T10:00:00-03:00",
    entriesOpen: true,
    inviteCode: "",
    memberships: [
      { userId: "ana", role: "admin", joinedAt: "2026-11-01T10:00:00-03:00" },
      { userId: "beto", role: "member", joinedAt: "2026-11-01T10:00:00-03:00" },
      { userId: "caio", role: "member", joinedAt: "2026-11-01T10:00:00-03:00" },
    ],
  };

  rank(userId: string, week: string, itemId = "x", plays = 3) {
    for (const category of ["artist", "track", "album"] as Category[])
      this.rankings.push({ userId, week, category, state: "ok", entries: [{ itemId: `${category}-${itemId}`, position: 1, plays }] });
  }

  async openWeek(friday: string) {
    if (this.weekStatus.get(friday) === "closed") return 0;
    if (!this.weekStatus.has(friday)) this.weekStatus.set(friday, "closing");
    const todo = [...this.connected].filter((u) => !this.rankings.some((r) => r.userId === u && r.week === friday) && !this.queued.includes(`${u}|${friday}`));
    this.queued.push(...todo.map((u) => `${u}|${friday}`));
    return todo.length;
  }
  async weeks() {
    return new Map([...this.weekStatus].sort());
  }
  async connectedUserIds() {
    return new Set(this.connected);
  }
  async rankingStates(friday: string) {
    return new Map(this.rankings.filter((r) => r.week === friday && r.category === "artist").map((r) => [r.userId, r.state] as const));
  }
  async markUnavailable(userId: string, friday: string) {
    this.unavailable.push(`${userId}|${friday}`);
    for (const category of ["artist", "track", "album"] as Category[]) this.rankings.push({ userId, week: friday, category, state: "failed", entries: [] });
  }
  async startedGroups() {
    return [this.group];
  }
  async storedCharts() {
    return new Set(this.charts.map((c) => `${c.friday}|${c.chart.category}`));
  }
  async rankingsOf(ids: string[]) {
    return this.rankings.filter((r) => ids.includes(r.userId));
  }
  async itemNames() {
    return (id: string) => ({ name: id });
  }
  async saveChart(chart: GroupWeekChart, friday: string, members: { userId: string; hadData: boolean }[]) {
    this.charts.push({ chart, friday, members });
  }
  async closeWeek(friday: string) {
    this.weekStatus.set(friday, "closed");
  }
}

const at = (iso: string) => () => new Date(iso);
// Sexta 27/11, 00h05: a semana de 20/11 acabou de terminar.
const FRIDAY = at("2026-11-27T00:05:00-03:00");

describe("rotina semanal", () => {
  it("abre a semana que acabou e põe na fila quem está conectado, uma vez só", async () => {
    const store = new MemoryRoutineStore();
    const r1 = await runRoutine({ store, now: FRIDAY });
    expect(r1.opened).toEqual({ week: "2026-11-20", queued: 2 });
    expect(store.weekStatus.get("2026-11-20")).toBe("closing");
    const r2 = await runRoutine({ store, now: FRIDAY });
    expect(r2.opened.queued).toBe(0);
  });

  it("o chart só fecha quando todos os membros conectados terminam; quem não tem Last.fm conta sem dados", async () => {
    const store = new MemoryRoutineStore();
    store.weekStatus.set("2026-11-13", "closed");
    store.rank("ana", "2026-11-13");
    store.rank("beto", "2026-11-13");
    await runRoutine({ store, now: FRIDAY });
    expect(store.charts.filter((c) => c.friday === "2026-11-13")).toHaveLength(3); // semana antiga gravada

    // Semana nova: só a Ana terminou.
    store.rank("ana", "2026-11-20", "y", 5);
    await runRoutine({ store, now: FRIDAY });
    expect(store.charts.some((c) => c.friday === "2026-11-20")).toBe(false);
    expect(store.weekStatus.get("2026-11-20")).toBe("closing");

    store.rank("beto", "2026-11-20", "y", 2);
    const r = await runRoutine({ store, now: FRIDAY });
    const artist = store.charts.find((c) => c.friday === "2026-11-20" && c.chart.category === "artist")!;
    expect(artist.chart.entries[0]).toMatchObject({ itemId: "artist-y", points: 50, plays: 7, movement: "new" });
    expect(artist.members).toEqual([
      { userId: "ana", hadData: true },
      { userId: "beto", hadData: true },
      { userId: "caio", hadData: false },
    ]);
    expect(r.closedWeeks).toEqual(["2026-11-20"]);
    expect(store.weekStatus.get("2026-11-20")).toBe("closed");
  });

  it("passadas 48 h, quem não terminou fecha sem dados (0 pontos) e o chart sai", async () => {
    const store = new MemoryRoutineStore();
    await runRoutine({ store, now: FRIDAY });
    store.rank("ana", "2026-11-20");
    // Sábado: ainda dentro do prazo.
    await runRoutine({ store, now: at("2026-11-28T12:00:00-03:00") });
    expect(store.unavailable).toEqual([]);
    // Domingo 00h: prazo vencido para o Beto.
    const r = await runRoutine({ store, now: at("2026-11-29T00:00:00-03:00") });
    expect(r.unavailable).toBe(1);
    expect(store.unavailable).toEqual(["beto|2026-11-20"]);
    const artist = store.charts.find((c) => c.friday === "2026-11-20" && c.chart.category === "artist")!;
    expect(artist.chart.unavailableUserIds).toEqual(["beto"]);
    expect(artist.chart.entries[0]).toMatchObject({ points: 25 });
    expect(artist.members.find((m) => m.userId === "beto")).toEqual({ userId: "beto", hadData: false });
    expect(store.weekStatus.get("2026-11-20")).toBe("closed");
  });

  it("chart já gravado não é gravado de novo", async () => {
    const store = new MemoryRoutineStore();
    store.weekStatus.set("2026-11-13", "closed");
    store.rank("ana", "2026-11-13");
    store.rank("beto", "2026-11-13");
    await runRoutine({ store, now: FRIDAY });
    const before = store.charts.length;
    await runRoutine({ store, now: FRIDAY });
    expect(store.charts.length).toBe(before);
  });

  it("semanas antes da data inicial do grupo não ganham chart", async () => {
    const store = new MemoryRoutineStore();
    store.weekStatus.set("2026-11-06", "closed");
    store.rank("ana", "2026-11-06");
    store.rank("beto", "2026-11-06");
    await runRoutine({ store, now: FRIDAY });
    expect(store.charts.some((c) => c.friday === "2026-11-06")).toBe(false);
  });
});
