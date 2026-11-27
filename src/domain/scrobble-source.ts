/**
 * Fonte dos rankings semanais (prioridades.md › Parte B — Fonte de dados).
 * A fonte fictícia (data/fixture-scrobble-source.ts) serve ao desenvolvimento
 * e aos testes; a fonte Last.fm entra na Parte C com a mesma interface.
 * Trocar de fonte não muda as telas nem o motor.
 */
import type { Category, UserRankingEntry } from "./types";

/**
 * Resultado da busca de uma semana de um usuário.
 * - ok: ranking da semana (lista vazia = não ouviu nada);
 * - failed: a busca falhou. Temporária: nova tentativa automática;
 *   permanente (perfil privado, autorização revogada): o usuário precisa corrigir.
 */
export type WeeklyFetchResult =
  | { status: "ok"; entries: UserRankingEntry[] }
  | { status: "failed"; failure: "temporary" | "permanent"; message: string };

export interface ScrobbleSource {
  /** Top 25 do usuário na semana (sexta 00h a quinta 23h59, Brasília), já com os IDs internos dos itens. */
  fetchWeeklyRanking(userId: string, weekId: string, category: Category): Promise<WeeklyFetchResult>;
}
