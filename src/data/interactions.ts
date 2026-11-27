/**
 * Interação de um item do chart do grupo (reações e comentários), com os
 * dados de quem comentou. Na Parte A é só leitura (prioridades › Decisões da Parte A).
 */
import type { Category, ItemComment, ItemReaction, User } from "@/domain/types";
import { itemInteractions } from "./fixtures/interactions";
import { getUser } from "./repository";

export interface ItemInteractionView {
  reactions: ItemReaction[];
  comments: (ItemComment & { user: User | null })[];
}

const EMPTY: ItemInteractionView = { reactions: [], comments: [] };

export function getItemInteraction(groupId: string, weekId: string, category: Category, itemId: string): ItemInteractionView {
  const found = itemInteractions.find(
    (i) => i.groupId === groupId && i.weekId === weekId && i.category === category && i.itemId === itemId,
  );
  if (!found) return EMPTY;
  return {
    reactions: found.reactions,
    comments: found.comments.map((c) => ({ ...c, user: getUser(c.userId) ?? null })),
  };
}
