"use client";

/**
 * Posições lidas sob demanda (plano do tempo de carregamento): o histórico
 * inteiro de uma pessoa (Perfil, etapa 4) e o chart dos grupos em rascunho
 * (calculado na hora com todos os membros; fora da leitura inicial). Enquanto
 * chega, a tela mostra o esqueleto só no bloco que depende disso. O que veio
 * do cache do aparelho aparece na hora e é relido por trás.
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Group } from "@/domain/types";
import { ensureFresh, ensureUserHistory, groupChartPairs, rankingNeeds, userHistoryPairs } from "./remote-store";
import type { Pair } from "./ranking-slices";
import { getDbVersion, subscribeDb } from "./store";

export type HistoryState = "loading" | "ready" | "error";

export function useRankingPairs(id: string | null, pairsOf: () => Pair[]): HistoryState {
  // Acompanha o banco: o que falta muda quando as posições chegam ou quando tudo é relido.
  const version = useSyncExternalStore(subscribeDb, getDbVersion, () => -1);
  const needs = id && version >= 0 ? rankingNeeds(pairsOf()) : { missing: [], stale: [] };
  const busy = needs.missing.length > 0 || needs.stale.length > 0;
  const key = id && busy ? `${id}|${version}` : "";
  const waiting = needs.missing.length > 0;
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    if (!key) return;
    ensureFresh(pairsOf()).catch(() => setFailed(key));
    // pairsOf muda a cada render; o key já diz quando reler.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (version < 0) return "loading";
  if (!waiting) return "ready";
  return failed === key ? "error" : "loading";
}

export function useUserHistory(userId: string | null): HistoryState {
  return useRankingPairs(userId, () => (userId ? userHistoryPairs(userId) : []));
}

/** Rankings que os charts destes grupos usam (só os em rascunho precisam; iniciados vêm gravados). */
export function useGroupCharts(groups: Group[]): HistoryState {
  const drafts = groups.filter((g) => g.status === "draft");
  const id = drafts.length ? drafts.map((g) => g.id).join(",") : null;
  return useRankingPairs(id, () => drafts.flatMap(groupChartPairs));
}

/** Tenta de novo depois de um erro (a tela de erro do bloco). */
export function retryGroupCharts(groups: Group[]): Promise<void> {
  return ensureFresh(groups.filter((g) => g.status === "draft").flatMap(groupChartPairs));
}

/** Para serviços (fora de componentes): espera o histórico antes de ler. */
export { ensureUserHistory };
