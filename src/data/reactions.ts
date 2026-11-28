/**
 * As 8 reações fixas (regras › Social da Fase 3 › Reações): valem no item do
 * chart e nos posts do Feed. Escolhidas em 28/11/2026 entre emoções positivas,
 * neutras e negativas, partindo das que aparecem no Figma. O banco usa a mesma
 * lista (private.reaction_emojis; um teste confere).
 */
export interface ReactionOption {
  emoji: string;
  /** Nome para leitores de tela e dica. */
  label: string;
}

export const REACTIONS: ReactionOption[] = [
  { emoji: "🔥", label: "Hit" },
  { emoji: "🏆", label: "Merecido" },
  { emoji: "💋", label: "Amei" },
  { emoji: "🪩", label: "Dançante" },
  { emoji: "😂", label: "Rindo" },
  { emoji: "🤔", label: "Hmm" },
  { emoji: "😭", label: "Chorei" },
  { emoji: "🥱", label: "Cansei" },
];

export function reactionLabel(emoji: string): string {
  return REACTIONS.find((r) => r.emoji === emoji)?.label ?? emoji;
}
