import "server-only";
/**
 * Processador da fila de sincronização (regras › Last.fm › Sincronização).
 *
 * - backfill (primeira conexão): todas as semanas fechadas desde a data mais
 *   antiga (03/01/2025) que a pessoa ainda não tem guardadas, da mais antiga
 *   para a mais recente, com o progresso visível. Se cair no meio, a próxima
 *   tentativa continua de onde parou (as semanas guardadas são puladas).
 * - weekly (rotina semanal, parte 5): uma semana.
 * - Falha temporária: volta para a fila com espera crescente (SYNC_RETRY);
 *   no erro 29, nunca antes do fim da pausa do Last.fm. Falha permanente: encerra.
 * - Só o top 25 vira item guardado; artista novo ganha foto pelo Deezer.
 */
import { ARTIST_PHOTO_RENEW_DAYS, MIN_GROUP_START_DATE, SYNC_RETRY } from "@/domain/constants";
import { MemoryItemCatalog } from "@/domain/item-catalog";
import type { FetchFailure } from "@/domain/scrobble-source";
import { addDays } from "@/domain/week-calendar";
import { priorStatsFrom, weekStartOfInstant } from "@/domain/weekly-ranking";
import type { DeezerArtistImages } from "@/server/images/deezer";
import type { LastfmClient } from "@/server/lastfm/client";
import { LastfmScrobbleSource } from "@/server/lastfm/source";
import type { JobOutcome, NewItem, SyncJob, SyncStore } from "./store";

/** Sextas das semanas fechadas desde `start` (inclusive) até a última fechada. */
export function closedWeeksSince(start: string, now: Date): string[] {
  const lastClosed = addDays(weekStartOfInstant(now), -7);
  const weeks: string[] = [];
  for (let w = start; w <= lastClosed; w = addDays(w, 7)) weeks.push(w);
  return weeks;
}

/** Espera antes da tentativa número `attempts + 1` (a última da lista se repete). */
export function retryDelayMinutes(attempts: number): number {
  const s = SYNC_RETRY.scheduleMinutes;
  return s[Math.min(Math.max(attempts, 1), s.length) - 1];
}

export function retryAt(failure: FetchFailure, attempts: number, now: Date): Date {
  const scheduled = new Date(now.getTime() + retryDelayMinutes(attempts) * 60_000);
  return failure.retryAfter && failure.retryAfter > scheduled ? failure.retryAfter : scheduled;
}

export interface WorkerDeps {
  store: SyncStore;
  client: LastfmClient;
  images: Pick<DeezerArtistImages, "find">;
  /** Sexta mais antiga a buscar (MIN_GROUP_START_DATE; no projeto de teste pode ser mais recente). */
  historyStart?: string;
  now?: () => Date;
  log?: (msg: string) => void;
}

export class SyncWorker {
  private catalog: MemoryItemCatalog | null = null;
  private imageChecked = new Set<string>();

  constructor(private readonly deps: WorkerDeps) {}

  /** Músicas mais tocadas no Last.fm, para confirmar uma foto do Deezer com nome diferente. null = falhou. */
  private topTracksOf = async (artist: string): Promise<string[] | null> => {
    const r = await this.deps.client.call<{ toptracks?: { track?: { name: string }[] } }>("artist.getTopTracks", {
      artist,
      limit: 50,
      autocorrect: 0,
    });
    if (!r.ok) return r.error.code === "6" ? [] : null;
    return (r.data.toptracks?.track ?? []).map((t) => t.name);
  };

  private now() {
    return this.deps.now?.() ?? new Date();
  }

  private async loadCatalog() {
    if (!this.catalog) {
      const snap = await this.deps.store.loadCatalog();
      this.catalog = new MemoryItemCatalog(snap.items, snap.aliases, snap.mbidLinks);
      this.imageChecked = snap.imageChecked;
    }
    return this.catalog;
  }

  /** Pega e processa um trabalho. false quando a fila não tem nada pronto. */
  async runOne(deadline?: number): Promise<boolean> {
    const job = await this.deps.store.claimJob();
    if (!job) return false;
    let result: JobOutcome;
    try {
      result = await this.process(job, deadline);
    } catch (e) {
      // Erro nosso (banco, código): temporário, para não perder o trabalho.
      const failure: FetchFailure = { status: "failed", failure: "temporary", code: "interno", message: String(e) };
      result = { outcome: "retry", code: "interno", message: "A sincronização falhou. Vamos tentar de novo.", retryAt: retryAt(failure, job.attempts, this.now()) };
      this.deps.log?.(`trabalho ${job.id}: erro interno: ${String(e)}`);
    }
    await this.deps.store.finishJob(job.id, result);
    this.deps.log?.(`trabalho ${job.id} (${job.kind}): ${result.outcome}${"code" in result ? ` ${result.code}` : ""}`);
    return true;
  }

  /**
   * Processa até a fila esvaziar (ou só ter trabalhos adiados). Com `deadline`
   * (horário em ms), não pega trabalho novo depois dele (limite de tempo do servidor).
   */
  async runUntilEmpty(deadline?: number): Promise<number> {
    let n = 0;
    while ((deadline === undefined || Date.now() < deadline) && (await this.runOne(deadline))) n++;
    return n;
  }

  /** Com `deadline`, para entre duas semanas quando o tempo acaba ("continue"); as semanas guardadas ficam. */
  private async process(job: SyncJob, deadline?: number): Promise<JobOutcome> {
    const { store } = this.deps;
    const catalog = await this.loadCatalog();
    // Histórico da pessoa para o desempate pelo pico (09/12/2026); recebe também as semanas buscadas agora.
    const history = await store.userRankings(job.userId);
    const source = new LastfmScrobbleSource({
      client: this.deps.client,
      catalog,
      linkOf: (id) => store.linkOf(id),
      priorOf: (_userId, friday, category) =>
        priorStatsFrom([...history].filter(([w]) => w < friday).map(([, byCategory]) => byCategory[category] ?? [])),
    });

    const saved = await store.savedWeeks(job.userId);
    const all = job.kind === "weekly" && job.weekId ? [job.weekId] : closedWeeksSince(this.deps.historyStart ?? MIN_GROUP_START_DATE, this.now());
    const missing = all.filter((w) => !saved.has(w));
    const total = missing.length;
    let done = 0;
    await store.setProgress(job.userId, done, total);

    for (const friday of missing) {
      if (deadline !== undefined && Date.now() >= deadline) return { outcome: "continue" };
      const week = await source.fetchWeek(job.userId, `w-${friday}`);
      if (week.status === "failed") {
        if (week.failure === "permanent") return { outcome: "failed", code: week.code ?? "?", message: week.message };
        return { outcome: "retry", code: week.code ?? "?", message: week.message, retryAt: retryAt(week, job.attempts, this.now()) };
      }
      await this.saveCatalogChanges(catalog);
      await store.saveWeek(job.userId, friday, week.rankings);
      history.set(friday, week.rankings);
      await this.fillArtistImages(catalog, week.rankings.artist.map((e) => e.itemId));
      done++;
      await store.setProgress(job.userId, done, total);
    }
    return { outcome: "done" };
  }

  /**
   * Artista que já existia (ex.: criado antes da busca no Deezer) e entrou no
   * top 25 sem foto: procura uma vez. Falha do Deezer: tenta de novo outra vez.
   */
  private async fillArtistImages(catalog: MemoryItemCatalog, ids: string[]) {
    for (const id of ids) {
      const item = catalog.get(id);
      if (!item || item.imageUrl || this.imageChecked.has(id)) continue;
      const found = await this.deps.images.find(item.name, this.topTracksOf);
      if (!found.ok) continue;
      item.imageUrl = found.url;
      this.imageChecked.add(id);
      await this.deps.store.saveImage(id, found.url);
    }
  }

  /** Procura no Deezer a foto de artistas sem foto nunca procurados e renova as procuradas há mais de ARTIST_PHOTO_RENEW_DAYS (até `limit` por vez). */
  async fillMissingArtistImages(limit = 100, deadline?: number): Promise<number> {
    let n = 0;
    const staleBefore = new Date(this.now().getTime() - ARTIST_PHOTO_RENEW_DAYS * 86_400_000);
    for (const a of await this.deps.store.artistsWithoutImage(limit, staleBefore)) {
      if (deadline !== undefined && Date.now() >= deadline) break;
      const found = await this.deps.images.find(a.name, this.topTracksOf);
      if (!found.ok) continue;
      // Renovação sem resultado não apaga a foto antiga (saveImage só troca quando acha).
      await this.deps.store.saveImage(a.id, found.url);
      this.imageChecked.add(a.id);
      const item = this.catalog?.get(a.id);
      if (item && found.url) item.imageUrl = found.url;
      if (found.url) n++;
    }
    return n;
  }

  /** Itens novos (com a foto do Deezer para artistas), aliases, MBIDs e imagens novas. */
  private async saveCatalogChanges(catalog: MemoryItemCatalog) {
    const changes = catalog.takeChanges();
    const newItems: NewItem[] = [];
    for (const item of changes.newItems) {
      let checkedAt: Date | null = this.now();
      if (item.category === "artist" && !item.imageUrl) {
        const found = await this.deps.images.find(item.name, this.topTracksOf);
        if (found.ok) item.imageUrl = found.url;
        else checkedAt = null; // o Deezer falhou: procurar de novo depois
      }
      if (checkedAt) this.imageChecked.add(item.id);
      newItems.push({ ...item, imageCheckedAt: checkedAt });
    }
    await this.deps.store.saveCatalog({ ...changes, newItems });
  }
}

/**
 * Data mais antiga da busca. Em produção, sempre 03/01/2025. No projeto de
 * teste, SYNC_HISTORY_WEEKS (ex.: 5) busca só as últimas N semanas.
 */
export function historyStartFromEnv(now = new Date()): string {
  const weeks = Number(process.env.SYNC_HISTORY_WEEKS);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const testRef = process.env.SUPABASE_TEST_PROJECT_REF ?? "";
  const isTestProject = Boolean(testRef) && url.includes(`${testRef}.supabase.co`);
  if (!isTestProject || !Number.isInteger(weeks) || weeks < 1) return MIN_GROUP_START_DATE;
  const lastClosed = addDays(weekStartOfInstant(now), -7);
  const start = addDays(lastClosed, -7 * (weeks - 1));
  return start < MIN_GROUP_START_DATE ? MIN_GROUP_START_DATE : start;
}
