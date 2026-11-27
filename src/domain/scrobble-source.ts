/**
 * Fonte dos rankings semanais (prioridades.md › Parte B — Fonte de dados).
 * A fonte fictícia (data/fixture-scrobble-source.ts) serve ao desenvolvimento
 * e aos testes; a fonte Last.fm (server/lastfm/source.ts) usa a mesma interface.
 * Trocar de fonte não muda as telas nem o motor.
 */
import type { Category, UserRankingEntry } from "./types";

export type SyncFailureKind = "temporary" | "permanent";

/** A busca falhou. Temporária: nova tentativa automática; permanente (perfil privado, autorização revogada): o usuário precisa corrigir. */
export interface FetchFailure {
  status: "failed";
  failure: SyncFailureKind;
  message: string;
  /** Código da fonte (no Last.fm: "17", "29", "rede"…), para o registro do erro. */
  code?: string;
  /** Limite da fonte: não tentar antes disso. */
  retryAfter?: Date;
}

/**
 * Resultado da busca de uma semana de um usuário numa categoria.
 * ok: ranking da semana (lista vazia = não ouviu nada).
 */
export type WeeklyFetchResult = { status: "ok"; entries: UserRankingEntry[] } | FetchFailure;

/** Resultado da semana inteira: as três categorias vêm da mesma busca. */
export type WeekFetchResult = { status: "ok"; rankings: Record<Category, UserRankingEntry[]> } | FetchFailure;

export interface ScrobbleSource {
  /** Top 25 do usuário na semana (sexta 00h a quinta 23h59, Brasília), já com os IDs internos dos itens. */
  fetchWeeklyRanking(userId: string, weekId: string, category: Category): Promise<WeeklyFetchResult>;
  /** As três categorias da semana de uma vez (no Last.fm, uma busca só). */
  fetchWeek(userId: string, weekId: string): Promise<WeekFetchResult>;
}
