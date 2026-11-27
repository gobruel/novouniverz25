"use client";

import { useEffect } from "react";
import type { LastfmConnection } from "@/domain/types";
import { isSupabaseMode } from "@/lib/supabase";
import { refreshRemote } from "./remote-store";

/** De quanto em quanto tempo a tela relê o estado enquanto sincroniza. */
const POLL_MS = 10_000;

/**
 * Enquanto a sincronização está na fila, rodando ou esperando nova tentativa,
 * relê o banco de tempos em tempos para o progresso andar sozinho na tela.
 */
export function useSyncPolling(connection: LastfmConnection) {
  const active = isSupabaseMode && (connection.status === "syncing" || (connection.status === "error" && connection.failure === "temporary"));
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => void refreshRemote(), POLL_MS);
    return () => clearInterval(id);
  }, [active]);
}
