import { useSyncExternalStore } from "react";
import { getDbVersion, subscribeDb } from "./store";

/**
 * Faz o componente (cliente) acompanhar o banco em memória. Devolve false no
 * servidor e até a primeira leitura do Supabase: a tela mostra o carregamento.
 */
export function useStoreReady(): boolean {
  return useSyncExternalStore(subscribeDb, getDbVersion, () => -1) >= 0;
}
