/**
 * Conquistas › Progresso e desbloqueios: PRÉVIA com dados de exemplo (teste do redesign,
 * 29/11/2026). [DECIDIR] quais conquistas existem, os nomes e as regras; nada aqui é calculado.
 */
export interface AchievementProgress {
  id: string;
  /** Símbolo curto dentro do carimbo. */
  mark: string;
  title: string;
  description: string;
  current: number;
  goal: number;
}

export const GROUP_PROGRESS_PREVIEW: AchievementProgress[] = [
  { id: "semanas-10", mark: "10", title: "10 semanas juntos", description: "O grupo completa 10 semanas fechadas.", current: 5, goal: 10 },
  { id: "plays-1000", mark: "∑", title: "1.000 plays no grupo", description: "Somando todas as semanas.", current: 724, goal: 1000 },
  { id: "trinca", mark: "3×", title: "Trinca", description: "O mesmo artista no #1 das três categorias na mesma semana.", current: 1, goal: 3 },
];
