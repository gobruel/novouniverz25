"use client";

import { useEffect } from "react";
import type { LastfmConnection } from "@/domain/types";
import { isSupabaseMode } from "@/lib/supabase";
import { refreshSyncStatus } from "./remote-store";

/** De quanto em quanto tempo a tela relê o estado enquanto sincroniza. */
const POLL_MS = 10_000;

/**
 * Enquanto a sincronização está na fila, rodando ou esperando nova tentativa,
 * relê só o estado da sincronização de tempos em tempos (o progresso anda sozinho na tela).
 */
export function useSyncPolling(connection: LastfmConnection) {
  const active = isSupabaseMode && (connection.status === "syncing" || (connection.status === "error" && connection.failure === "temporary"));
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => void refreshSyncStatus(), POLL_MS);
    return () => clearInterval(id);
  }, [active]);
}
