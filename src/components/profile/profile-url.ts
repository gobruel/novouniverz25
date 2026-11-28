/** Estado do Perfil na URL (?aba=, ?categoria=, ?semana=, ?editar=1). */
export type ProfileTab = "chart" | "conquistas" | "amigos" | "configuracao";

/** Abas visíveis. Conquistas sai até existir (redesign: sem placeholders; o visual está em proposta-5). */
export const PROFILE_TABS: ProfileTab[] = ["chart", "amigos", "configuracao"];

export function parseProfileTab(value: string | null): ProfileTab {
  return PROFILE_TABS.includes(value as ProfileTab) ? (value as ProfileTab) : "chart";
}
