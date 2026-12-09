import { describe, expect, it } from "vitest";
import type { CatalogChanges } from "@/domain/item-catalog";
import { weekWindow } from "@/domain/lastfm-week";
import type { Category, MusicItem, UserRankingEntry } from "@/domain/types";
import { weekFromFriday } from "@/domain/week-calendar";
import { fakeClient, recentTracksBody, scrobble } from "@/server/lastfm/__tests__/fake-lastfm";
import type { JobOutcome, NewItem, SyncJob, SyncStore } from "../store";
import { SyncWorker, closedWeeksSince, retryDelayMinutes } from "../worker";

// "Agora": sábado, 28/11/2026. Última semana fechada: 20/11.
const NOW = new Date("2026-11-28T12:00:00-03:00");

class MemoryStore implements SyncStore {
  jobs: (SyncJob & { status: string })[] = [];
  finished: { id: number; result: JobOutcome }[] = [];
  progress: [number, number][] = [];
  weeks = new Map<string, Record<Category, UserRankingEntry[]>>();
  items: NewItem[] = [];
  aliases: CatalogChanges["newAliases"] = [];
  links: Record<string, { username: string; sessionKey?: string }> = { u1: { username: "pessoa", sessionKey: "sk" } };

  async claimJob() {
    const j = this.jobs.find((x) => x.status === "queued");
    if (!j) return null;
    j.status = "running";
    j.attempts++;
    return { ...j };
  }
  async finishJob(id: number, result: JobOutcome) {
    this.finished.push({ id, result });
    this.jobs.find((j) => j.id === id)!.status = result.outcome === "retry" ? "waiting" : result.outcome === "continue" ? "queued" : result.outcome;
  }
  async setProgress(_u: string, done: number, total: number) {
    this.progress.push([done, total]);
  }
  async linkOf(u: string) {
    return this.links[u] ?? null;
  }
  async savedWeeks(u: string) {
    return new Set([...this.weeks.keys()].filter((k) => k.startsWith(`${u}|`)).map((k) => k.split("|")[1]));
  }
  async userRankings(u: string) {
    return new Map([...this.weeks].filter(([k]) => k.startsWith(`${u}|`)).map(([k, v]) => [k.split("|")[1], v] as const));
  }
  async loadCatalog() {
    return { items: this.catalogItems, aliases: [], mbidLinks: [], imageChecked: new Set<string>() };
  }
  async saveCatalog(c: Omit<CatalogChanges, "newItems"> & { newItems: NewItem[] }) {
    this.items.push(...c.newItems);
    this.aliases.push(...c.newAliases);
  }
  images: [string, string | null][] = [];
  async saveImage(id: string, url: string | null) {
    this.images.push([id, url]);
  }
  catalogItems: MusicItem[] = [];
  async artistsWithoutImage() {
    return this.catalogItems.filter((i) => i.category === "artist" && !i.imageUrl).map((i) => ({ id: i.id, name: i.name }));
  }
  async saveWeek(u: string, friday: string, rankings: Record<Category, UserRankingEntry[]>) {
    this.weeks.set(`${u}|${friday}`, rankings);
  }
}

/** Last.fm falso: um scrobble de "Rosalía" por semana; semanas em `fail` dão o erro pedido. */
function lastfm(fail: Record<string, number> = {}) {
  return fakeClient((p) => {
    const from = Number(p.get("from"));
    const friday = new Date((from - 0) * 1000 - 3 * 3600_000).toISOString().slice(0, 10);
    if (fail[friday]) return { body: { error: fail[friday], message: "x" } };
    return { body: recentTracksBody([scrobble(from + 60, "Rosalía", "Despechá", { album: "Motomami", image: "https://img/capa.jpg" })]) };
  });
}

const deezer = (url: string | null = "https://deezer/rosalia.jpg") => ({ calls: [] as string[], async find(name: string) {
  this.calls.push(name);
  return { ok: true as const, url };
} });

function worker(store: MemoryStore, fail: Record<string, number> = {}, images = deezer()) {
  const f = lastfm(fail);
  return { f, images, w: new SyncWorker({ store, client: f.client, images, historyStart: "2026-10-23", now: () => NOW }) };
}

describe("semanas e esperas", () => {
  it("semanas fechadas desde a data inicial até a última fechada", () => {
    expect(closedWeeksSince("2026-10-23", NOW)).toEqual(["2026-10-23", "2026-10-30", "2026-11-06", "2026-11-13", "2026-11-20"]);
    // Na sexta 00h a semana anterior já fechou.
    expect(closedWeeksSince("2026-11-13", new Date("2026-11-27T00:00:00-03:00"))).toEqual(["2026-11-13", "2026-11-20"]);
    expect(closedWeeksSince("2026-12-04", NOW)).toEqual([]);
  });

  it("espera crescente: 5, 15, 60, 180 min e depois 6 h", () => {
    expect([1, 2, 3, 4, 5, 6, 9].map(retryDelayMinutes)).toEqual([5, 15, 60, 180, 360, 360, 360]);
  });
});

describe("histórico na primeira conexão", () => {
  it("sem tempo na rodada, volta para a fila sem erro e continua na próxima", async () => {
    const store = new MemoryStore();
    store.jobs.push({ id: 1, userId: "u1", kind: "backfill", weekId: null, attempts: 0, status: "queued" });
    const { w } = worker(store);
    expect(await w.runOne(Date.now() - 1)).toBe(true);
    expect(store.finished).toEqual([{ id: 1, result: { outcome: "continue" } }]);
    expect(store.weeks.size).toBe(0);
    expect(await w.runUntilEmpty()).toBe(1);
    expect(store.finished[1]).toEqual({ id: 1, result: { outcome: "done" } });
    expect(store.weeks.size).toBe(5);
  });

  it("busca as 5 semanas, grava os rankings e mostra o progresso", async () => {
    const store = new MemoryStore();
    store.jobs.push({ id: 1, userId: "u1", kind: "backfill", weekId: null, attempts: 0, status: "queued" });
    const { w, f } = worker(store);
    expect(await w.runUntilEmpty()).toBe(1);
    expect(store.finished).toEqual([{ id: 1, result: { outcome: "done" } }]);
    expect([...store.weeks.keys()]).toEqual(["2026-10-23", "2026-10-30", "2026-11-06", "2026-11-13", "2026-11-20"].map((d) => `u1|${d}`));
    expect(store.progress).toEqual([[0, 5], [1, 5], [2, 5], [3, 5], [4, 5], [5, 5]]);
    // A janela pedida ao Last.fm é a da semana, com a sessão da pessoa.
    const first = f.calls[0];
    expect(Number(first.get("from"))).toBe(weekWindow(weekFromFriday("2026-10-23")).from);
    expect(first.get("sk")).toBe("sk");
  });

  it("item é criado uma vez só (as semanas seguintes reconhecem) e o artista novo ganha a foto do Deezer", async () => {
    const store = new MemoryStore();
    store.jobs.push({ id: 1, userId: "u1", kind: "backfill", weekId: null, attempts: 0, status: "queued" });
    const { w, images } = worker(store);
    await w.runUntilEmpty();
    expect(store.items.map((i) => [i.category, i.name])).toEqual([
      ["artist", "Rosalía"],
      ["track", "Despechá"],
      ["album", "Motomami"],
    ]);
    expect(images.calls).toEqual(["Rosalía"]);
    expect(store.items[0]).toMatchObject({ imageUrl: "https://deezer/rosalia.jpg" });
    expect(store.items[1]).toMatchObject({ imageUrl: "https://img/capa.jpg" });
    expect(store.items.every((i) => i.imageCheckedAt)).toBe(true);
  });

  it("artista que já existia sem foto (ex.: da semente) também ganha a foto do Deezer, uma vez", async () => {
    const store = new MemoryStore();
    store.catalogItems = [{ id: "beyonce", category: "artist", name: "Rosalía", imageUrl: null }];
    store.jobs.push({ id: 1, userId: "u1", kind: "backfill", weekId: null, attempts: 0, status: "queued" });
    const { w, images } = worker(store);
    await w.runUntilEmpty();
    expect(images.calls).toEqual(["Rosalía"]); // 5 semanas, uma busca só
    expect(store.images).toEqual([["beyonce", "https://deezer/rosalia.jpg"]]);
    expect(store.items.some((i) => i.category === "artist")).toBe(false); // não criou outro
  });

  it("procura a foto dos artistas guardados sem foto (fora da fila)", async () => {
    const store = new MemoryStore();
    store.catalogItems = [
      { id: "a1", category: "artist", name: "Beyoncé", imageUrl: null },
      { id: "a2", category: "artist", name: "Marina Sena", imageUrl: "https://ja/tem.jpg" },
    ];
    const { w, images } = worker(store);
    expect(await w.fillMissingArtistImages()).toBe(1);
    expect(images.calls).toEqual(["Beyoncé"]);
    expect(store.images).toEqual([["a1", "https://deezer/rosalia.jpg"]]);
  });

  it("Deezer sem resultado: artista fica sem foto, mas marcado como procurado", async () => {
    const store = new MemoryStore();
    store.jobs.push({ id: 1, userId: "u1", kind: "backfill", weekId: null, attempts: 0, status: "queued" });
    const { w } = worker(store, {}, deezer(null));
    await w.runUntilEmpty();
    expect(store.items[0]).toMatchObject({ category: "artist", imageUrl: null });
    expect(store.items[0].imageCheckedAt).not.toBeNull();
  });

  it("falha temporária no meio: guarda o que já veio, volta para a fila e continua de onde parou", async () => {
    const store = new MemoryStore();
    store.jobs.push({ id: 1, userId: "u1", kind: "backfill", weekId: null, attempts: 0, status: "queued" });
    const { w } = worker(store, { "2026-11-06": 11 });
    await w.runUntilEmpty();
    expect(store.finished[0].result).toMatchObject({ outcome: "retry", code: "11" });
    const r = store.finished[0].result as Extract<JobOutcome, { outcome: "retry" }>;
    expect(r.retryAt.getTime() - NOW.getTime()).toBe(5 * 60_000);
    expect(store.weeks.size).toBe(2);

    // Nova tentativa, com o Last.fm de volta: só as 3 que faltam.
    store.jobs[0].status = "queued";
    store.progress = [];
    const again = worker(store);
    await again.w.runUntilEmpty();
    expect(store.weeks.size).toBe(5);
    expect(store.progress[0]).toEqual([0, 3]);
    expect(again.f.calls).toHaveLength(3);
  });

  it("perfil privado: falha permanente, sem nova tentativa", async () => {
    const store = new MemoryStore();
    store.jobs.push({ id: 1, userId: "u1", kind: "backfill", weekId: null, attempts: 0, status: "queued" });
    const { w } = worker(store, { "2026-10-23": 17 });
    await w.runUntilEmpty();
    expect(store.finished[0].result).toMatchObject({ outcome: "failed", code: "17" });
    expect(store.weeks.size).toBe(0);
  });

  it("erro 29: a próxima tentativa respeita a pausa do Last.fm", async () => {
    const store = new MemoryStore();
    store.jobs.push({ id: 1, userId: "u1", kind: "backfill", weekId: null, attempts: 3, status: "queued" });
    const { w } = worker(store, { "2026-10-23": 29 });
    await w.runUntilEmpty();
    const r = store.finished[0].result as Extract<JobOutcome, { outcome: "retry" }>;
    // 4ª tentativa: espera da lista (180 min) é maior que a pausa do erro 29 (1 min).
    expect(r.code).toBe("29");
    expect(Math.round((r.retryAt.getTime() - NOW.getTime()) / 60_000)).toBe(180);
  });

  it("semana já guardada não é buscada de novo", async () => {
    const store = new MemoryStore();
    store.weeks.set("u1|2026-10-23", { artist: [], track: [], album: [] });
    store.jobs.push({ id: 1, userId: "u1", kind: "backfill", weekId: null, attempts: 0, status: "queued" });
    const { w, f } = worker(store);
    await w.runUntilEmpty();
    expect(f.calls).toHaveLength(4);
  });

  it("trabalho semanal busca só a semana dele", async () => {
    const store = new MemoryStore();
    store.jobs.push({ id: 1, userId: "u1", kind: "weekly", weekId: "2026-11-20", attempts: 0, status: "queued" });
    const { w } = worker(store);
    await w.runUntilEmpty();
    expect([...store.weeks.keys()]).toEqual(["u1|2026-11-20"]);
  });
});
