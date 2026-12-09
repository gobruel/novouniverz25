import "server-only";
/**
 * O que a fila precisa do banco. A implementação real (supabase-store.ts) usa
 * a chave de serviço; os testes usam uma em memória. Separar isso deixa o
 * processador da fila (worker.ts) testável sem banco.
 */
import type { CatalogChanges } from "@/domain/item-catalog";
import type { Category, ItemAlias, ItemMbidLink, MusicItem, UserRankingEntry } from "@/domain/types";
import type { LastfmLink } from "@/server/lastfm/source";

export interface SyncJob {
  id: number;
  userId: string;
  kind: "backfill" | "weekly";
  /** Sexta "AAAA-MM-DD" (só no trabalho semanal). */
  weekId: string | null;
  attempts: number;
}

export type JobOutcome =
  | { outcome: "done" }
  /** Acabou o tempo da rodada no meio do histórico: volta para o fim da fila, sem erro. */
  | { outcome: "continue" }
  | { outcome: "retry"; code: string; message: string; retryAt: Date }
  | { outcome: "failed"; code: string; message: string };

export interface CatalogSnapshot {
  items: MusicItem[];
  aliases: ItemAlias[];
  mbidLinks: ItemMbidLink[];
  /** Itens cuja imagem já foi procurada (achada ou não). */
  imageChecked: Set<string>;
}

/** Item novo a gravar, com a data em que a imagem foi procurada (null: procurar depois). */
export type NewItem = MusicItem & { imageCheckedAt: Date | null };

export interface SyncStore {
  claimJob(): Promise<SyncJob | null>;
  finishJob(jobId: number, result: JobOutcome): Promise<void>;
  setProgress(userId: string, done: number, total: number): Promise<void>;
  linkOf(userId: string): Promise<LastfmLink | null>;
  /** Sextas com ranking já guardado para a pessoa. */
  savedWeeks(userId: string): Promise<Set<string>>;
  /** Rankings guardados da pessoa (sexta → categoria → top 25), para o desempate pelo pico. */
  userRankings(userId: string): Promise<Map<string, Record<Category, UserRankingEntry[]>>>;
  loadCatalog(): Promise<CatalogSnapshot>;
  /** Grava itens novos, aliases, MBIDs e imagens novas (antes dos rankings que os usam). */
  saveCatalog(changes: Omit<CatalogChanges, "newItems"> & { newItems: NewItem[] }): Promise<void>;
  /** Foto procurada para um item que já existia (url null: procurou e não achou). */
  saveImage(itemId: string, imageUrl: string | null): Promise<void>;
  /** Artistas sem foto nunca procurados e, com `staleBefore`, os procurados antes dessa data (renovação). */
  artistsWithoutImage(limit: number, staleBefore?: Date): Promise<{ id: string; name: string }[]>;
  /** Grava o ranking das três categorias da semana (cria a semana se faltar). */
  saveWeek(userId: string, friday: string, rankings: Record<Category, UserRankingEntry[]>): Promise<void>;
}
