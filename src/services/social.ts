/**
 * Amizade (pedido + aceite). Simulada ou com o Supabase, com a mesma interface.
 */
import { MOCK_LATENCY_MS } from "@/data/fixtures/accounts";
import { getDb, updateDb } from "@/data/mock-store";
import { refreshRemote } from "@/data/remote-store";
import { friendshipBetween } from "@/domain/social-rules";
import { isSupabaseMode, supabase } from "@/lib/supabase";

export type FriendActionResult = { ok: true } | { ok: false; error: "invalid" };

const wait = () => new Promise((r) => setTimeout(r, MOCK_LATENCY_MS / 2));

const mockSocialService = {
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

async function call(fn: string, args: Record<string, unknown>): Promise<FriendActionResult> {
  const { error } = await supabase().rpc(fn, args);
  await refreshRemote();
  return error ? { ok: false, error: "invalid" } : { ok: true };
}

const supabaseSocialService: typeof mockSocialService = {
  sendRequest: (_fromId, toId) => call("send_friend_request", { p_to: toId }),
  accept: (friendshipId) => call("accept_friend_request", { p_id: friendshipId }),
  removeRequest: (friendshipId) => call("remove_friend_request", { p_id: friendshipId }),
};

export const socialService = isSupabaseMode ? supabaseSocialService : mockSocialService;
