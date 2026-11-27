import type { User } from "@/domain/types";

/**
 * Usuários fictícios. Cobrem (prioridades.md › Fixture inicial):
 * - membro sem Last.fm conectado (Lia);
 * - membro com menos histórico (Theo, conectou depois e entrou depois do início);
 * - membro que saiu do grupo e está com falha permanente (Rafa);
 * - conta apagada que aparece como "Usuário removido";
 * - usuária sem nenhum grupo (Bia), para o Dashboard vazio;
 * - amigos fora dos grupos do Gabriel (Lucas, Otávio sem dados, Luiza, Laura sem a última semana);
 * - 18 ouvintes de apoio que só existem para lotar o Coral da Firma (20 membros).
 */
/** Ouvintes de apoio do Coral da Firma. */
export const fillerUserIds = Array.from({ length: 18 }, (_, i) => `u-coral-${String(i + 1).padStart(2, "0")}`);

export const users: User[] = [
  {
    id: "u-gabriel",
    email: "gabriel@univer25.test",
    memberSince: "2025-03-07T10:00:00-03:00",
    displayName: "Gabriel",
    handle: "aliensuperstar",
    avatarColor: "#f2552c",
    lastfm: { status: "connected", username: "aliensuperstar", lastSyncAt: "2026-11-20T03:12:00-03:00" },
  },
  {
    id: "u-solange",
    email: "solange@univer25.test",
    memberSince: "2025-04-12T10:00:00-03:00",
    displayName: "Solange",
    handle: "piaget",
    avatarColor: "#f7c6d9",
    lastfm: { status: "connected", username: "piaget", lastSyncAt: "2026-11-20T03:40:00-03:00" },
  },
  {
    id: "u-theo",
    email: "theo@univer25.test",
    memberSince: "2026-10-28T10:00:00-03:00",
    displayName: "Theo",
    handle: "cowboycarter",
    avatarColor: "#bdebc9",
    lastfm: { status: "syncing", username: "cowboycarter", lastSyncAt: "2026-11-20T04:02:00-03:00" },
  },
  {
    id: "u-lia",
    email: "lia@univer25.test",
    memberSince: "2026-11-02T10:00:00-03:00",
    displayName: "Lia Nakamura-Albuquerque",
    handle: "lia",
    avatarColor: "#fbe7a5",
    lastfm: { status: "disconnected" },
  },
  {
    id: "u-rafa",
    email: "rafa@univer25.test",
    memberSince: "2025-08-20T10:00:00-03:00",
    displayName: "Rafa",
    handle: "rafa.ouve",
    avatarColor: "#d48fb5",
    lastfm: {
      status: "error",
      username: "rafa.ouve",
      lastSyncAt: "2026-11-06T03:30:00-03:00",
      failure: "permanent",
      message: "Autorização do Last.fm revogada. Reconecte sua conta.",
    },
  },
  {
    id: "u-removido",
    displayName: "Usuário removido",
    handle: "",
    avatarColor: "#828282",
    lastfm: { status: "disconnected" },
    removed: true,
  },
  {
    id: "u-bia",
    email: "bia@univer25.test",
    memberSince: "2026-09-15T10:00:00-03:00",
    displayName: "Bia",
    handle: "biaouvetudo",
    avatarColor: "#b9cfff",
    lastfm: { status: "connected", username: "biaouvetudo", lastSyncAt: "2026-11-20T03:55:00-03:00" },
  },
  // Amigos do Gabriel que não estão em grupo com ele (perfil visitado e aba Amigos).
  {
    id: "u-lucas",
    email: "lucas@univer25.test",
    memberSince: "2025-06-02T10:00:00-03:00",
    displayName: "Lucas",
    handle: "caju",
    avatarColor: "#d48fb5",
    lastfm: { status: "connected", username: "caju", lastSyncAt: "2026-11-20T03:20:00-03:00" },
  },
  {
    id: "u-otavio",
    email: "otavio@univer25.test",
    memberSince: "2026-11-10T10:00:00-03:00",
    displayName: "Otávio",
    handle: "ogarotin",
    avatarColor: "#fbe7a5",
    // Conectou, mas ainda não tem nenhuma semana fechada: perfil visitado sem dados.
    lastfm: { status: "syncing", username: "ogarotin" },
  },
  {
    id: "u-luiza",
    email: "luiza@univer25.test",
    memberSince: "2025-09-14T10:00:00-03:00",
    displayName: "Luiza",
    handle: "atomica",
    avatarColor: "#fbe7a5",
    lastfm: { status: "connected", username: "atomica", lastSyncAt: "2026-11-20T04:10:00-03:00" },
  },
  {
    id: "u-laura",
    email: "laura@univer25.test",
    memberSince: "2025-03-07T10:00:00-03:00",
    displayName: "Laura",
    handle: "maeve",
    avatarColor: "#fbe7a5",
    // Sem dados na última semana: o top 5 vem da semana anterior.
    lastfm: { status: "connected", username: "maeve", lastSyncAt: "2026-11-13T03:00:00-03:00" },
  },
  ...fillerUsers(),
];

function fillerUsers(): User[] {
  const names = [
    "Ana", "Bruno", "Caio", "Duda", "Enzo", "Fê", "Gui", "Helô", "Igor",
    "Jú", "Kiko", "Léo", "Malu", "Nico", "Otto", "Pri", "Quel", "Rita",
  ];
  const colors = ["#f2552c", "#f7c6d9", "#bdebc9", "#fbe7a5", "#d48fb5", "#b9cfff"];
  return names.map((displayName, i) => ({
    id: fillerUserIds[i],
    displayName,
    handle: `coral.${i + 1}`,
    avatarColor: colors[i % colors.length],
    lastfm: { status: "connected", username: `coral.${i + 1}`, lastSyncAt: "2026-11-20T05:00:00-03:00" },
  }));
}
