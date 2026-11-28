/**
 * Privacidade do perfil e convite para grupo (regras › Social da Fase 3 ›
 * Privacidade do perfil e Notificações). O banco confere tudo; aqui ficam as
 * mesmas regras para a tela não oferecer o que o banco vai recusar.
 */
import type { Category } from "./types";

export type FriendRequestsFrom = "everyone" | "shared-groups";
export type GroupInvitesFrom = "everyone" | "friends";

export interface PrivacySettings {
  /** Top 1 da semana na prévia (quem não é amigo nem divide grupo, e visitantes). */
  showTopInPreview: boolean;
  friendRequests: FriendRequestsFrom;
  /** Aparecer em "Dos seus grupos" (sugestões). */
  inSuggestions: boolean;
  groupInvites: GroupInvitesFrom;
}

/** Padrão de quem nunca mexeu (decidido em 28/11/2026). */
export const DEFAULT_PRIVACY: PrivacySettings = {
  showTopInPreview: false,
  friendRequests: "everyone",
  inSuggestions: true,
  groupInvites: "everyone",
};

export function privacyOrDefault(p: Partial<PrivacySettings> | undefined): PrivacySettings {
  return { ...DEFAULT_PRIVACY, ...p };
}

/** Pedido de amizade novo: com "só quem divide um grupo", quem não divide não pede. */
export function canSendFriendRequest(target: Partial<PrivacySettings> | undefined, sharesGroup: boolean): boolean {
  return privacyOrDefault(target).friendRequests === "everyone" || sharesGroup;
}

/** Convite para grupo: com "só amigos", quem não é amigo não convida. */
export function canInviteToGroup(target: Partial<PrivacySettings> | undefined, areFriends: boolean): boolean {
  return privacyOrDefault(target).groupInvites === "everyone" || areFriends;
}

/** Sugestões "Dos seus grupos": some quem desligou. */
export function showInSuggestions(target: Partial<PrivacySettings> | undefined): boolean {
  return privacyOrDefault(target).inSuggestions;
}

/** O #1 de cada categoria da última semana fechada, na prévia (só com o interruptor ligado). */
export interface PreviewTop {
  /** Sexta da semana. */
  week: string;
  items: { category: Category; name: string; artistName: string | null; imageUrl: string | null; plays: number }[];
}

/** Por que o convite não foi (respostas de invite_to_group). */
export type InviteError =
  | "not-found"
  | "self"
  | "already-member"
  | "already-invited"
  | "privacy"
  | "entries-closed"
  | "group-full"
  | "not-allowed"
  | "network";

/** Por que um convite recebido não pode ser aceito agora. */
export type InvitationBlock = "expired" | "already-member" | "group-limit" | "entries-closed" | "group-full";

/** O @ digitado vira o formato do banco (sem "@", minúsculo, sem espaços). */
export function normalizeHandle(raw: string): string {
  return raw.trim().replace(/^@+/, "").toLowerCase();
}
