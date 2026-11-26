import { AlertTriangle, CheckCircle2, Link2Off, RefreshCw } from "lucide-react";
import type { LastfmConnection } from "@/domain/types";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Button } from "./Button";

/**
 * Última sincronização sempre visível, e estados "sincronizando",
 * falha temporária (nova tentativa automática) e falha permanente.
 */
export function SyncStatus({
  connection,
  onRetry,
  retryDisabled,
  className,
}: {
  connection: LastfmConnection;
  onRetry?: () => void;
  /** Intervalo mínimo entre usos do "Tentar novamente". */
  retryDisabled?: boolean;
  className?: string;
}) {
  const last =
    "lastSyncAt" in connection && connection.lastSyncAt
      ? `Última sincronização: ${formatDateTime(connection.lastSyncAt)}`
      : null;

  return (
    <div role="status" className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 text-label2", className)}>
      {connection.status === "connected" && (
        <span className="inline-flex items-center gap-1.5 text-fg-muted">
          <CheckCircle2 size={14} className="text-success-500" aria-hidden />
          {last}
        </span>
      )}
      {connection.status === "syncing" && (
        <span className="inline-flex items-center gap-1.5 text-info-200">
          <RefreshCw size={14} className="animate-spin" aria-hidden />
          Sincronização em andamento{last ? ` · ${last}` : ""}
        </span>
      )}
      {connection.status === "disconnected" && (
        <span className="inline-flex items-center gap-1.5 text-fg-muted">
          <Link2Off size={14} aria-hidden />
          Last.fm não conectado
        </span>
      )}
      {connection.status === "error" && (
        <>
          <span className="inline-flex items-center gap-1.5 text-warning-500">
            <AlertTriangle size={14} aria-hidden />
            {connection.failure === "temporary"
              ? "Falha temporária: tentaremos de novo automaticamente."
              : connection.message}
          </span>
          {last ? <span className="text-fg-muted">{last}</span> : null}
          {connection.failure === "temporary" && onRetry ? (
            <Button size="sm" variant="ghost" onClick={onRetry} disabled={retryDisabled}>
              Tentar novamente
            </Button>
          ) : null}
        </>
      )}
    </div>
  );
}
