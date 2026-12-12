"use client";

/**
 * Histórico inteiro de uma pessoa, sob demanda (plano do tempo de carregamento,
 * etapa 4): o Perfil pede ao abrir; enquanto chega, a tela mostra o esqueleto.
 * Depois de uma releitura completa do banco o histórico sai da memória e é
 * pedido de novo sozinho.
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import { ensureUserHistory, missingHistoryWeeks } from "./remote-store";
import { getDbVersion, subscribeDb } from "./store";

export type HistoryState = "loading" | "ready" | "error";

export function useUserHistory(userId: string | null): HistoryState {
  // Acompanha o banco: o que falta muda quando as posições chegam ou quando tudo é relido.
  const version = useSyncExternalStore(subscribeDb, getDbVersion, () => -1);
  const missing = userId && version >= 0 ? missingHistoryWeeks(userId).length : 0;
  const key = userId && missing > 0 ? `${userId}|${version}` : "";
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    if (!key || !userId) return;
    ensureUserHistory(userId).catch(() => setFailed(key));
  }, [key, userId]);
  if (version < 0) return "loading";
  if (!key) return "ready";
  return failed === key ? "error" : "loading";
}

/** Para serviços (fora de componentes): espera o histórico antes de ler. */
export { ensureUserHistory };
