/**
 * Amizade (pedido + aceite), desfazer amizade, bloquear e denunciar, pelas
 * funções do banco. Quem age sai da sessão; o banco confere as regras.
 */
import { refreshParts, refreshRemote } from "@/data/remote-store";
import type { ReportReason } from "@/data/report-reasons";
import { supabase } from "@/lib/supabase";

export type FriendActionResult = { ok: true } | { ok: false; error: "invalid" };
export type ReportResult = { ok: true } | { ok: false; error: "too-many" | "too-long" | "invalid" };

/**
 * `onlyFriendships`: pedido recusado ou cancelado (pendente não muda quem vê o quê),
 * relê só as amizades. Enviar (pode virar amizade na hora), aceitar, desfazer e bloquear mudam o acesso: relê tudo.
 */
async function call(fn: string, args: Record<string, unknown>, onlyFriendships = false): Promise<FriendActionResult> {
  const { error } = await supabase().rpc(fn, args);
  await (onlyFriendships ? refreshParts(["friendships"]) : refreshRemote());
  return error ? { ok: false, error: "invalid" } : { ok: true };
}

export const socialService = {
  /** Envia um pedido. Se a outra pessoa já tinha pedido, vira amizade. */
  sendRequest: (toId: string) => call("send_friend_request", { p_to: toId }),
  /** Só quem recebeu o pedido aceita. */
  accept: (friendshipId: string) => call("accept_friend_request", { p_id: friendshipId }),
  /** Recusar (quem recebeu) ou cancelar (quem enviou) um pedido pendente. */
  removeRequest: (friendshipId: string) => call("remove_friend_request", { p_id: friendshipId }, true),
  /** Desfazer amizade: o outro não é avisado. */
  unfriend: (userId: string) => call("unfriend", { p_user: userId }),
  /** Bloquear: desfaz amizade e pedidos; silencioso. */
  block: (userId: string) => call("block_user", { p_user: userId }),
  unblock: (userId: string) => call("unblock_user", { p_user: userId }),
  /** Denúncia de uma pessoa: fica gravada para a moderação (ninguém lê pelo app). */
  async report(userId: string, reason: ReportReason, details: string): Promise<ReportResult> {
    const { error } = await supabase().rpc("report_user", { p_user: userId, p_reason: reason, p_details: details });
    if (!error) return { ok: true };
    const code = /too-many|too-long/.exec(error.message)?.[0] as "too-many" | "too-long" | undefined;
    return { ok: false, error: code ?? "invalid" };
  },
};
