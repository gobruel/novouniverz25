"use client";

import { AlertTriangle, CheckCircle2, Clock, Link2Off, RefreshCw } from "lucide-react";
import type { LastfmConnection } from "@/domain/types";
import { LASTFM_SYNC_PAUSED } from "@/domain/constants";
import { canRetryNow, retryAvailableAt, syncProgress } from "@/domain/sync-status";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import { useNow } from "@/lib/use-now";
import { Button } from "./Button";

/**
 * Última sincronização sempre visível, e os estados: na fila, sincronizando
 * (com "semana X de Y" e a porcentagem), falha temporária (nova tentativa
 * automática, com a hora, e "Tentar novamente" depois do intervalo mínimo) e
 * falha permanente (a pessoa precisa corrigir).
 */
export function SyncStatus({
  connection,
  onRetry,
  retryDisabled,
  now,
  className,
}: {
  connection: LastfmConnection;
  /** Só o dono recebe o botão "Tentar novamente". */
  onRetry?: () => void;
  /** Enquanto o pedido está saindo. */
  retryDisabled?: boolean;
  /** Hora de referência (padrão: a hora atual, no navegador). */
  now?: Date;
  className?: string;
}) {
  const clock = useNow();
  const reference = now ?? clock;
  const last =
    "lastSyncAt" in connection && connection.lastSyncAt
      ? `Última sincronização: ${formatDateTime(connection.lastSyncAt)}`
      : null;
  // Falha temporária com o Last.fm parado (erro 33): ninguém tenta de novo e a faixa do topo explica.
  const pausedHere = LASTFM_SYNC_PAUSED && connection.status === "error" && connection.failure === "temporary";
  const progress = "progress" in connection && connection.progress ? syncProgress(connection.progress.done, connection.progress.total) : null;

  return (
    <div role="status" className={cn("flex flex-col gap-2 text-label2", className)}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {connection.status === "connected" && (
          <span className="inline-flex items-center gap-1.5 text-fg-muted">
            <CheckCircle2 size={14} className="text-success-500" aria-hidden />
            {last}
          </span>
        )}
        {connection.status === "syncing" &&
          (connection.queued ? (
            <span className="inline-flex items-center gap-1.5 text-info-200">
              <Clock size={14} aria-hidden />
              Na fila para sincronizar{last ? ` · ${last}` : ""}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-info-200">
              <RefreshCw size={14} className="animate-spin" aria-hidden />
              {progress
                ? `Sincronizando: semana ${progress.done} de ${progress.total} (${progress.percent}%)`
                : "Sincronização em andamento"}
              {last ? <span className="text-fg-muted"> · {last}</span> : null}
            </span>
          ))}
        {connection.status === "disconnected" && (
          <span className="inline-flex items-center gap-1.5 text-fg-muted">
            <Link2Off size={14} aria-hidden />
            Last.fm não conectado
          </span>
        )}
        {/* Last.fm parado: a faixa do topo já avisa; aqui fica só a última sincronização (10/12/2026). */}
        {connection.status === "error" && pausedHere && last ? <span className="text-fg-muted">{last}</span> : null}
        {connection.status === "error" && !pausedHere && (
          <>
            <span className="inline-flex items-center gap-1.5 text-warning-500">
              <AlertTriangle size={14} aria-hidden />
              {connection.message}
              {connection.failure === "temporary" && !LASTFM_SYNC_PAUSED
                ? " Não precisa fazer nada: a gente tenta de novo sozinho" +
                  (connection.nextRetryAt ? ` (${formatDateTime(connection.nextRetryAt)}).` : ".")
                : null}
            </span>
            {last ? <span className="text-fg-muted">{last}</span> : null}
            {onRetry && !LASTFM_SYNC_PAUSED ? <RetryButton connection={connection} onRetry={onRetry} busy={retryDisabled} now={reference} /> : null}
          </>
        )}
      </div>
      {/* Com o Last.fm parado a barra ficaria vazia e parada: some até voltar. */}
      {progress && !LASTFM_SYNC_PAUSED ? (
        <div
          role="progressbar"
          aria-label="Progresso da sincronização"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percent}
          className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-surface"
        >
          <div className="h-full rounded-full bg-primary-500 transition-[width]" style={{ width: `${progress.percent}%` }} />
        </div>
      ) : null}
    </div>
  );
}

function RetryButton({
  connection,
  onRetry,
  busy,
  now,
}: {
  connection: Extract<LastfmConnection, { status: "error" }>;
  onRetry: () => void;
  busy?: boolean;
  /** null: ainda no servidor (sem hora): o botão espera o navegador. */
  now: Date | null;
}) {
  // Falha permanente se corrige reconectando (o botão "Reconectar" fica ao lado); aqui só a temporária.
  if (connection.failure !== "temporary") return null;
  const ready = now !== null && canRetryNow(connection.lastAttemptAt, now);
  const at = retryAvailableAt(connection.lastAttemptAt);
  return (
    <span className="inline-flex items-center gap-2">
      <Button size="sm" variant="ghost" onClick={onRetry} disabled={busy || !ready}>
        Tentar novamente
      </Button>
      {now && !ready && at ? <span className="text-fg-muted">Disponível em {formatDateTime(at.toISOString())}</span> : null}
    </span>
  );
}
