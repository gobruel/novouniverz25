/**
 * Leitura do chart do grupo (simulada na Parte A). Na Fase 2 a mesma
 * interface lê o chart guardado no Supabase, sem mudar as telas.
 *
 * O modo simulado pode forçar uma falha, para ver o estado de erro.
 */
import { MOCK_LATENCY_MS } from "@/data/fixtures/accounts";
import { readGroupWeek, type GroupWeekResult } from "@/data/group-chart";
import { readPersonalWeek, type PersonalWeekResult } from "@/data/personal-chart";
import { getGroup } from "@/data/repository";
import type { Category } from "@/domain/types";

export type ChartLoadResult = GroupWeekResult | { status: "error"; message: string };
export type PersonalChartLoadResult = PersonalWeekResult | { status: "error"; message: string };

export interface ChartService {
  loadGroupWeek(groupId: string, weekId: string | null, category: Category): Promise<ChartLoadResult>;
  /** Chart pessoal (Perfil). */
  loadPersonalWeek(userId: string, weekId: string | null, category: Category): Promise<PersonalChartLoadResult>;
}

let simulatedFailure = false;
const failureListeners = new Set<() => void>();

/** Modo simulado: faz a próxima leitura do chart falhar. */
export function setSimulatedChartFailure(on: boolean) {
  simulatedFailure = on;
  failureListeners.forEach((l) => l());
}

export function getSimulatedChartFailure() {
  return simulatedFailure;
}

export function subscribeSimulatedChartFailure(listener: () => void) {
  failureListeners.add(listener);
  return () => {
    failureListeners.delete(listener);
  };
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const mockChartService: ChartService = {
  async loadGroupWeek(groupId, weekId, category) {
    await wait(Math.round(MOCK_LATENCY_MS * 0.6));
    if (simulatedFailure) return { status: "error", message: "Ops. Estamos enfrentando um problema." };
    const group = getGroup(groupId);
    if (!group) return { status: "error", message: "Grupo não encontrado." };
    return readGroupWeek(group, weekId, category);
  },
  async loadPersonalWeek(userId, weekId, category) {
    await wait(Math.round(MOCK_LATENCY_MS * 0.6));
    if (simulatedFailure) return { status: "error", message: "Ops. Estamos enfrentando um problema." };
    return readPersonalWeek(userId, weekId, category);
  },
};

export const chartService: ChartService = mockChartService;
