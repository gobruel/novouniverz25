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

/** Bloqueios vistos por quem está logado (regras › Social da Fase 3 › Bloquear e denunciar). */
export interface BlockState {
  /** Quem eu bloqueei. */
  blocked: string[];
  /** Quem me bloqueou. */
  blockedBy: string[];
}

export const NO_BLOCKS: BlockState = { blocked: [], blockedBy: [] };

export type BlockStatus = "none" | "blocked" | "blocked-by";

/** "blocked": eu bloqueei; "blocked-by": a pessoa me bloqueou (se os dois, vale o meu). */
export function blockStatus(blocks: BlockState, targetId: string): BlockStatus {
  if (blocks.blocked.includes(targetId)) return "blocked";
  if (blocks.blockedBy.includes(targetId)) return "blocked-by";
  return "none";
}

/**
 * Perfil completo só para quem divide um grupo ativo ou é amigo (decidido em 26/11/2026),
 * e nunca com bloqueio em qualquer direção (28/11/2026). O grupo em comum continua
 * igual: o bloqueio só muda o que a tela de perfil mostra.
 */
export function canViewProfile(groups: Group[], all: Friendship[], viewerId: string, targetId: string, blocks: BlockState = NO_BLOCKS): boolean {
  if (viewerId === targetId) return true;
  if (blockStatus(blocks, targetId) !== "none") return false;
  return friendStatus(all, viewerId, targetId) === "friends" || sharedGroups(groups, viewerId, targetId).length > 0;
}

/**
 * Match entre amigos (revisto em 29/11/2026): por categoria, (plays de A nos
 * itens em comum + plays de B nos itens em comum) ÷ (total de plays de A + de B)
 * no top `size` de cada um; o resultado é a média das três categorias, de 0 a 100.
 * Categoria sem nenhum play conta como 0.
 */
export function friendMatch(a: Record<Category, UserRankingEntry[]>, b: Record<Category, UserRankingEntry[]>, size = 25): number {
  const categories: Category[] = ["artist", "track", "album"];
  const perCategory = categories.map((c) => {
    const topA = a[c].filter((e) => e.position <= size);
    const topB = b[c].filter((e) => e.position <= size);
    const idsA = new Set(topA.map((e) => e.itemId));
    const idsB = new Set(topB.map((e) => e.itemId));
    const total = topA.reduce((s, e) => s + e.plays, 0) + topB.reduce((s, e) => s + e.plays, 0);
    if (total === 0) return 0;
    const common =
      topA.filter((e) => idsB.has(e.itemId)).reduce((s, e) => s + e.plays, 0) +
      topB.filter((e) => idsA.has(e.itemId)).reduce((s, e) => s + e.plays, 0);
    return common / total;
  });
  return Math.round((perCategory.reduce((s, v) => s + v, 0) / categories.length) * 100);
}

/** Frase abaixo do Match com você (faixas decididas em 27/11/2026; conferir com a fórmula de 29/11/2026). */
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

/** Itens em comum entre duas pessoas, por categoria, com mais plays somados primeiro. */
export function commonItems(a: Record<Category, UserRankingEntry[]>, b: Record<Category, UserRankingEntry[]>): Record<Category, string[]> {
  const out = {} as Record<Category, string[]>;
  for (const c of ["artist", "track", "album"] as Category[]) {
    const playsB = new Map(b[c].map((e) => [e.itemId, e.plays]));
    out[c] = a[c]
      .filter((e) => playsB.has(e.itemId))
      .map((e) => ({ id: e.itemId, plays: e.plays + (playsB.get(e.itemId) ?? 0) }))
      .sort((x, y) => y.plays - x.plays || x.id.localeCompare(y.id))
      .map((x) => x.id);
  }
  return out;
}

/** Match do grupo: os `n` pares mais parecidos e os `n` menos parecidos (sem repetir), decidido em 29/11/2026. */
export function extremePairs<T extends { percent: number }>(pairs: T[], n = 3): { top: T[]; bottom: T[] } {
  const sorted = [...pairs].sort((x, y) => y.percent - x.percent);
  const top = sorted.slice(0, n);
  const bottom = sorted.slice(Math.max(n, sorted.length - n)).reverse();
  return { top, bottom };
}
