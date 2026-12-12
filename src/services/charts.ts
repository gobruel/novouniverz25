/**
 * Leitura do chart da semana (grupo e pessoal) a partir do que já foi
 * carregado do banco. Uma falha inesperada vira o estado de erro da tela.
 */
import { readGroupWeek, type GroupWeekResult } from "@/data/group-chart";
import { readPersonalWeek, type PersonalWeekResult } from "@/data/personal-chart";
import { getGroup } from "@/data/repository";
import { ensureUserHistory } from "@/data/remote-store";
import type { Category } from "@/domain/types";

export type ChartLoadResult = GroupWeekResult | { status: "error"; message: string };
export type PersonalChartLoadResult = PersonalWeekResult | { status: "error"; message: string };

const ERROR = { status: "error", message: "Ops. Estamos enfrentando um problema." } as const;

export const chartService = {
  async loadGroupWeek(groupId: string, weekId: string | null, category: Category): Promise<ChartLoadResult> {
    try {
      const group = getGroup(groupId);
      if (!group) return { status: "error", message: "Grupo não encontrado." };
      return readGroupWeek(group, weekId, category);
    } catch {
      return ERROR;
    }
  },
  /** Chart pessoal (Perfil). */
  async loadPersonalWeek(userId: string, weekId: string | null, category: Category): Promise<PersonalChartLoadResult> {
    try {
      // O histórico inteiro só vem ao abrir o Perfil (plano do tempo de carregamento, etapa 4).
      await ensureUserHistory(userId);
      return readPersonalWeek(userId, weekId, category);
    } catch {
      return ERROR;
    }
  },
};
