import type { ItemInteraction } from "@/domain/types";

/**
 * Reações e comentários de exemplo (interação item - chat.jpeg). Na Parte A
 * o painel é só visual: reagir e comentar ficam desabilitados.
 * Cobre: item com reações e comentários, item só com reações, nome longo de
 * comentário, comentário de quem saiu do grupo (Rafa) e item sem nada.
 */
const W4 = "w-2026-11-06";
const W5 = "w-2026-11-13";

export const itemInteractions: ItemInteraction[] = [
  {
    groupId: "g-univerzais",
    weekId: W5,
    category: "artist",
    itemId: "a-madonna",
    reactions: [
      { emoji: "🏆", label: "troféu", count: 3 },
      { emoji: "😍", label: "apaixonado", count: 2 },
      { emoji: "🍉", label: "melancia", count: 1 },
    ],
    comments: [
      { id: "c-1", userId: "u-gabriel", text: "eu não tô acreditando nisso aqui não", createdAt: "2026-11-20T09:12:00-03:00" },
      { id: "c-2", userId: "u-solange", text: "amoooooooooo", createdAt: "2026-11-20T10:40:00-03:00" },
    ],
  },
  {
    groupId: "g-univerzais",
    weekId: W5,
    category: "artist",
    itemId: "a-gaga",
    reactions: [{ emoji: "🔥", label: "fogo", count: 2 }],
    comments: [],
  },
  {
    groupId: "g-univerzais",
    weekId: W5,
    category: "track",
    itemId: "t-bring",
    reactions: [
      { emoji: "😍", label: "apaixonado", count: 2 },
      { emoji: "💃", label: "dançando", count: 1 },
    ],
    comments: [
      {
        id: "c-3",
        userId: "u-theo",
        text: "não acredito que essa música passou a semana inteira no repeat e mesmo assim não cansei, o refrão é perfeito demais",
        createdAt: "2026-11-20T12:01:00-03:00",
      },
    ],
  },
  {
    groupId: "g-univerzais",
    weekId: W4,
    category: "artist",
    itemId: "a-charli",
    reactions: [{ emoji: "💚", label: "coração verde", count: 3 }],
    comments: [{ id: "c-4", userId: "u-rafa", text: "brat summer nunca acaba", createdAt: "2026-11-13T08:30:00-03:00" }],
  },
];
