import type { Friendship } from "@/domain/types";

/**
 * Amizades (pedido + aceite). Cobrem:
 * - amigos que também estão em grupo com o Gabriel (Solange, Theo);
 * - amigos fora dos grupos dele (Lucas, Otávio, Luiza, Laura, Jú do Coral);
 * - pedido recebido pelo Gabriel (Bia) e pedido enviado por ele (Lia).
 */
const accepted = (id: string, a: string, b: string, at: string): Friendship => ({
  id,
  requesterId: a,
  addresseeId: b,
  status: "accepted",
  createdAt: at,
  acceptedAt: at,
});

export const friendships: Friendship[] = [
  accepted("f-1", "u-gabriel", "u-solange", "2025-04-20T10:00:00-03:00"),
  accepted("f-2", "u-theo", "u-gabriel", "2026-10-29T10:00:00-03:00"),
  accepted("f-3", "u-lucas", "u-gabriel", "2025-06-05T10:00:00-03:00"),
  accepted("f-4", "u-gabriel", "u-otavio", "2026-11-11T10:00:00-03:00"),
  accepted("f-5", "u-luiza", "u-gabriel", "2025-10-01T10:00:00-03:00"),
  accepted("f-6", "u-gabriel", "u-laura", "2025-03-08T10:00:00-03:00"),
  accepted("f-7", "u-coral-10", "u-gabriel", "2026-03-07T10:00:00-03:00"),
  { id: "f-8", requesterId: "u-bia", addresseeId: "u-gabriel", status: "pending", createdAt: "2026-11-18T10:00:00-03:00" },
  { id: "f-9", requesterId: "u-gabriel", addresseeId: "u-lia", status: "pending", createdAt: "2026-11-19T10:00:00-03:00" },
];
