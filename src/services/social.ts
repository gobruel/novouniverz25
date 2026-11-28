/**
 * Amizade (pedido + aceite), pelas funções do banco. Quem pede, aceita ou
 * recusa sai da sessão; o banco confere as regras.
 */
import { refreshRemote } from "@/data/remote-store";
import { supabase } from "@/lib/supabase";

export type FriendActionResult = { ok: true } | { ok: false; error: "invalid" };

async function call(fn: string, args: Record<string, unknown>): Promise<FriendActionResult> {
  const { error } = await supabase().rpc(fn, args);
  await refreshRemote();
  return error ? { ok: false, error: "invalid" } : { ok: true };
}

export const socialService = {
  /** Envia um pedido. Se a outra pessoa já tinha pedido, vira amizade. */
  sendRequest: (toId: string) => call("send_friend_request", { p_to: toId }),
  /** Só quem recebeu o pedido aceita. */
  accept: (friendshipId: string) => call("accept_friend_request", { p_id: friendshipId }),
  /** Recusar (quem recebeu) ou cancelar (quem enviou) um pedido pendente. */
  removeRequest: (friendshipId: string) => call("remove_friend_request", { p_id: friendshipId }),
};
