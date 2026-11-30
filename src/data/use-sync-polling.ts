"use client";

import { useEffect, useSyncExternalStore } from "react";
import { wakeSyncQueue } from "@/services/profile";
import { refreshSyncStatus } from "./remote-store";
import { getDb, subscribeDb } from "./store";

/** De quanto em quanto tempo a tela relê o estado enquanto sincroniza. */
const POLL_MS = 10_000;
/** De quanto em quanto tempo a tela acorda a fila enquanto sincroniza (o servidor limita a 1 por minuto). */
const WAKE_MS = 120_000;

type Phase = "idle" | "syncing" | "retrying";

/** Estado da sincronização de quem está logado, como texto (estável entre leituras). */
function currentPhase(): Phase {
  const db = getDb();
  const me = db.users.find((u) => u.id === db.session.userId);
  const c = me?.lastfm;
  if (!c) return "idle";
  if (c.status === "syncing") return "syncing";
  if (c.status === "error" && c.failure === "temporary") return "retrying";
  return "idle";
}

/**
 * Montado uma vez para o app inteiro (SessionGate), em qualquer tela logada.
 * Enquanto a sincronização está na fila, rodando ou esperando nova tentativa,
 * relê só o estado da sincronização de tempos em tempos (o progresso anda sozinho na tela).
 * Enquanto sincroniza, também acorda a fila: se uma rodada do servidor cair,
 * a próxima retoma de onde parou sem esperar o agendador diário.
 */
export function useSyncPolling() {
  const phase = useSyncExternalStore(subscribeDb, currentPhase, () => "idle" as Phase);
  useEffect(() => {
    if (phase === "idle") return;
    const id = setInterval(() => void refreshSyncStatus(), POLL_MS);
    return () => clearInterval(id);
  }, [phase]);
  useEffect(() => {
    if (phase !== "syncing") return;
    wakeSyncQueue();
    const id = setInterval(wakeSyncQueue, WAKE_MS);
    return () => clearInterval(id);
  }, [phase]);
}
