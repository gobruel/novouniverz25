/** Estado do Perfil na URL (?aba=, ?categoria=, ?semana=, ?editar=1). */
export type ProfileTab = "chart" | "almanaque" | "conquistas" | "amigos" | "configuracao";

export const PROFILE_TABS: ProfileTab[] = ["chart", "almanaque", "conquistas", "amigos", "configuracao"];

export function parseProfileTab(value: string | null): ProfileTab {
  return PROFILE_TABS.includes(value as ProfileTab) ? (value as ProfileTab) : "chart";
}
