import type { User } from "@/domain/types";

/**
 * Usuários fictícios. Cobrem (prioridades.md › Fixture inicial):
 * - membro sem Last.fm conectado (Lia);
 * - membro com menos histórico (Theo, conectou depois e entrou depois do início);
 * - membro que saiu do grupo e está com falha permanente (Rafa);
 * - conta apagada que aparece como "Usuário removido".
 */
export const users: User[] = [
  {
    id: "u-gabriel",
    displayName: "Gabriel",
    handle: "aliensuperstar",
    avatarColor: "#f2552c",
    lastfm: { status: "connected", username: "aliensuperstar", lastSyncAt: "2026-11-20T03:12:00-03:00" },
  },
  {
    id: "u-solange",
    displayName: "Solange",
    handle: "piaget",
    avatarColor: "#f7c6d9",
    lastfm: { status: "connected", username: "piaget", lastSyncAt: "2026-11-20T03:40:00-03:00" },
  },
  {
    id: "u-theo",
    displayName: "Theo",
    handle: "cowboycarter",
    avatarColor: "#bdebc9",
    lastfm: { status: "syncing", username: "cowboycarter", lastSyncAt: "2026-11-20T04:02:00-03:00" },
  },
  {
    id: "u-lia",
    displayName: "Lia Nakamura-Albuquerque",
    handle: "lia",
    avatarColor: "#fbe7a5",
    lastfm: { status: "disconnected" },
  },
  {
    id: "u-rafa",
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
];
