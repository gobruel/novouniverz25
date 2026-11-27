/**
 * Amizade, visita a perfil e Match entre amigos (prioridades › Decisões da Parte A;
 * regras-do-univer25 › Match). Funções puras: entram nos testes da Parte B.
 */
import { activeMembers } from "./group-rules";
import type { Category, Friendship, Group, UserRankingEntry } from "./types";

export type FriendStatus = "self" | "none" | "outgoing" | "incoming" | "friends";

export function friendshipBetween(all: Friendship[], a: string, b: string): Friendship | undefined {
  return all.find((f) => (f.requesterId === a && f.addresseeId === b) || (f.requesterId === b && f.addresseeId === a));
}

/** Situação da amizade vista por quem está olhando (viewer). */
export function friendStatus(all: Friendship[], viewerId: string, targetId: string): FriendStatus {
  if (viewerId === targetId) return "self";
  const f = friendshipBetween(all, viewerId, targetId);
  if (!f) return "none";
  if (f.status === "accepted") return "friends";
  return f.requesterId === viewerId ? "outgoing" : "incoming";
}

/** Grupos em que as duas pessoas estão ativas. */
export function sharedGroups(groups: Group[], a: string, b: string): Group[] {
  return groups.filter((g) => {
    const ids = activeMembers(g).map((m) => m.userId);
    return ids.includes(a) && ids.includes(b);
  });
}

/** Perfil completo só para quem divide um grupo ativo ou é amigo (decidido em 26/11/2026). */
export function canViewProfile(groups: Group[], all: Friendship[], viewerId: string, targetId: string): boolean {
  if (viewerId === targetId) return true;
  return friendStatus(all, viewerId, targetId) === "friends" || sharedGroups(groups, viewerId, targetId).length > 0;
}

/**
 * Match entre amigos: itens em comum no top 25 das duas pessoas ÷ 25, por
 * categoria; o resultado é a média das três categorias, de 0 a 100.
 */
export function friendMatch(a: Record<Category, UserRankingEntry[]>, b: Record<Category, UserRankingEntry[]>, size = 25): number {
  const categories: Category[] = ["artist", "track", "album"];
  const perCategory = categories.map((c) => {
    const ids = new Set(a[c].filter((e) => e.position <= size).map((e) => e.itemId));
    const common = b[c].filter((e) => e.position <= size && ids.has(e.itemId)).length;
    return common / size;
  });
  return Math.round((perCategory.reduce((s, v) => s + v, 0) / categories.length) * 100);
}

/** Frase abaixo do Match com você (faixas decididas em 27/11/2026, pensadas para a regra ÷ 25). */
export const MATCH_LABELS: { min: number; label: string }[] = [
  { min: 70, label: "Quase perfeito!" },
  { min: 50, label: "Já é amizade sincera!" },
  { min: 30, label: "Boa sintonia" },
  { min: 15, label: "Tem coisa em comum" },
  { min: 0, label: "Gostos diferentes" },
];

export function matchLabel(percent: number): string {
  return (MATCH_LABELS.find((b) => percent >= b.min) ?? MATCH_LABELS[MATCH_LABELS.length - 1]).label;
}
