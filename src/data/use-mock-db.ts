import { useSyncExternalStore } from "react";
import { getDbVersion, subscribeDb } from "./mock-store";

/**
 * Faz o componente (cliente) acompanhar o banco simulado.
 * Devolve false no servidor e na hidratação: a tela mostra o carregamento
 * até ler o localStorage, evitando divergência entre servidor e navegador.
 */
export function useMockDbReady(): boolean {
  return useSyncExternalStore(subscribeDb, getDbVersion, () => -1) >= 0;
}
