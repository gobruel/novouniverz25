/**
 * Interação de um item do chart do grupo (reações e comentários). Reagir e
 * comentar entram na Fase 3; até lá o balão abre vazio.
 */
import type { Category, ItemComment, ItemReaction, User } from "@/domain/types";

export interface ItemInteractionView {
  reactions: ItemReaction[];
  comments: (ItemComment & { user: User | null })[];
}

const EMPTY: ItemInteractionView = { reactions: [], comments: [] };

export function getItemInteraction(groupId: string, weekId: string, category: Category, itemId: string): ItemInteractionView {
  void groupId;
  void weekId;
  void category;
  void itemId;
  return EMPTY;
}
