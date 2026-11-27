/**
 * Estado da sincronização para a tela (regras › Last.fm › Sincronização).
 * Funções puras.
 */
import { SYNC_RETRY } from "./constants";

/** Progresso da busca: "semana 3 de 5" e a porcentagem (arredondada para baixo, 100 só no fim). */
export function syncProgress(done: number, total: number): { done: number; total: number; percent: number } | null {
  if (!Number.isFinite(total) || total <= 0) return null;
  const d = Math.min(Math.max(done, 0), total);
  return { done: d, total, percent: Math.floor((d / total) * 100) };
}

/** A partir de quando o "Tentar novamente" pode ser usado (intervalo mínimo desde a última tentativa). */
export function retryAvailableAt(lastAttemptAt: string | undefined): Date | null {
  if (!lastAttemptAt) return null;
  return new Date(new Date(lastAttemptAt).getTime() + SYNC_RETRY.manualMinMinutes * 60_000);
}

export function canRetryNow(lastAttemptAt: string | undefined, now: Date): boolean {
  const at = retryAvailableAt(lastAttemptAt);
  return !at || now >= at;
}
