/**
 * Amizade simulada (pedido + aceite). Na Fase 2 a mesma interface usa o Supabase.
 */
import { MOCK_LATENCY_MS } from "@/data/fixtures/accounts";
import { getDb, updateDb } from "@/data/mock-store";
import { friendshipBetween } from "@/domain/social-rules";

export type FriendActionResult = { ok: true } | { ok: false; error: "invalid" };

const wait = () => new Promise((r) => setTimeout(r, MOCK_LATENCY_MS / 2));

export const socialService = {
  /** Envia um pedido. Se a outra pessoa já tinha pedido, vira amizade. */
  async sendRequest(fromId: string, toId: string): Promise<FriendActionResult> {
    await wait();
    if (fromId === toId) return { ok: false, error: "invalid" };
    const existing = friendshipBetween(getDb().friendships, fromId, toId);
    const now = new Date().toISOString();
    if (existing?.status === "accepted") return { ok: true };
    if (existing && existing.requesterId === toId) {
      updateDb((db) => ({
        ...db,
        friendships: db.friendships.map((f) => (f.id === existing.id ? { ...f, status: "accepted", acceptedAt: now } : f)),
      }));
      return { ok: true };
    }
    if (existing) return { ok: true };
    updateDb((db) => ({
      ...db,
      friendships: [
        ...db.friendships,
        { id: `f-${Date.now().toString(36)}`, requesterId: fromId, addresseeId: toId, status: "pending", createdAt: now },
      ],
    }));
    return { ok: true };
  },

  /** Só quem recebeu o pedido aceita. */
  async accept(friendshipId: string, userId: string): Promise<FriendActionResult> {
    await wait();
    const f = getDb().friendships.find((x) => x.id === friendshipId);
    if (!f || f.status !== "pending" || f.addresseeId !== userId) return { ok: false, error: "invalid" };
    const now = new Date().toISOString();
    updateDb((db) => ({
      ...db,
      friendships: db.friendships.map((x) => (x.id === friendshipId ? { ...x, status: "accepted", acceptedAt: now } : x)),
    }));
    return { ok: true };
  },

  /** Recusar (quem recebeu) ou cancelar (quem enviou) um pedido pendente. */
  async removeRequest(friendshipId: string, userId: string): Promise<FriendActionResult> {
    await wait();
    const f = getDb().friendships.find((x) => x.id === friendshipId);
    if (!f || f.status !== "pending" || (f.addresseeId !== userId && f.requesterId !== userId)) return { ok: false, error: "invalid" };
    updateDb((db) => ({ ...db, friendships: db.friendships.filter((x) => x.id !== friendshipId) }));
    return { ok: true };
  },
};
