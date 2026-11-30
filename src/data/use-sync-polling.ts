"use client";

import { useEffect } from "react";
import type { LastfmConnection } from "@/domain/types";
import { wakeSyncQueue } from "@/services/profile";
import { refreshSyncStatus } from "./remote-store";

/** De quanto em quanto tempo a tela relê o estado enquanto sincroniza. */
const POLL_MS = 10_000;
/** De quanto em quanto tempo a tela acorda a fila enquanto sincroniza (o servidor limita a 1 por minuto). */
const WAKE_MS = 120_000;

/**
 * Enquanto a sincronização está na fila, rodando ou esperando nova tentativa,
 * relê só o estado da sincronização de tempos em tempos (o progresso anda sozinho na tela).
 * Enquanto sincroniza, também acorda a fila: se uma rodada do servidor cair,
 * a próxima retoma de onde parou sem esperar o agendador diário.
 */
export function useSyncPolling(connection: LastfmConnection) {
  const syncing = connection.status === "syncing";
  const active = syncing || (connection.status === "error" && connection.failure === "temporary");
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => void refreshSyncStatus(), POLL_MS);
    return () => clearInterval(id);
  }, [active]);
  useEffect(() => {
    if (!syncing) return;
    wakeSyncQueue();
    const id = setInterval(wakeSyncQueue, WAKE_MS);
    return () => clearInterval(id);
  }, [syncing]);
}
