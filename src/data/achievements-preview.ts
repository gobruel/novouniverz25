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

/** Níveis das certificações (teste do redesign): só a cor do aro e do centro do disco; os nomes não aparecem. */
export type AchievementTier = "bronze" | "ouro" | "platina" | "diamante";

export const TIER_COLOR: Record<AchievementTier, string> = {
  bronze: "#cd7f32",
  ouro: "#fab205",
  platina: "#e5e4e2",
  diamante: "#b9f2ff",
};

export interface AchievementPreview {
  id: string;
  title: string;
  description: string;
  tier: AchievementTier;
  /** Quem ou o que levou (texto da plaquinha); vazio = bloqueada. */
  holder: string | null;
}

/** PRÉVIA com dados de exemplo: [DECIDIR] lista, níveis e regras das conquistas. */
export const ACHIEVEMENTS_PREVIEW: AchievementPreview[] = [
  { id: "reinado", title: "Reinado", description: "4 semanas seguidas no #1", tier: "diamante", holder: "Charli xcx" },
  { id: "estreia-no-topo", title: "Estreia no topo", description: "Entrou direto em #1", tier: "platina", holder: "Postura · IZA" },
  { id: "maratona", title: "Maratona", description: "300+ plays numa semana", tier: "ouro", holder: "gabriex" },
  { id: "a-volta", title: "A volta", description: "Saiu e voltou ao Top 3", tier: "bronze", holder: "ADÉLA" },
  { id: "trinca", title: "Trinca", description: "#1 nas três categorias na mesma semana", tier: "ouro", holder: null },
  { id: "ano-completo", title: "Ano completo", description: "52 semanas de grupo", tier: "diamante", holder: null },
  { id: "unanimidade", title: "Unanimidade", description: "Todos com o mesmo #1 pessoal", tier: "platina", holder: null },
  { id: "mil-vozes", title: "Mil vozes", description: "1.000 plays no grupo", tier: "ouro", holder: null },
];
