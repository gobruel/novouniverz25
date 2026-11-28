/**
 * Convite para grupo pela plataforma (regras › Social da Fase 3 › Notificações):
 * qualquer membro, com as entradas abertas, convida pelo @ completo; quem recebe
 * aceita ou recusa pela notificação. O banco confere limites, bloqueio e privacidade.
 */
import { fetchNotifications } from "@/data/notifications";
import { refreshRemote } from "@/data/remote-store";
import type { InvitationBlock, InviteError } from "@/domain/privacy-rules";
import { normalizeHandle } from "@/domain/privacy-rules";
import { dbErrorCode, supabase } from "@/lib/supabase";

export type InviteResult = { ok: true; displayName: string; handle: string } | { ok: false; error: InviteError };
export type AcceptInvitationResult = { ok: true; slug: string } | { ok: false; error: InvitationBlock | "invalid" | "network" };

const INVITE_ERRORS: InviteError[] = ["not-found", "self", "already-member", "already-invited", "privacy", "entries-closed", "group-full", "not-allowed"];
const ACCEPT_ERRORS = ["expired", "already-member", "group-limit", "entries-closed", "group-full", "invalid"] as const;

export const invitationService = {
  async invite(groupId: string, handle: string): Promise<InviteResult> {
    const h = normalizeHandle(handle);
    if (!h) return { ok: false, error: "not-found" };
    const { data, error } = await supabase().rpc("invite_to_group", { p_group: groupId, p_handle: h });
    if (error) {
      const code = dbErrorCode(error) as InviteError | null;
      return { ok: false, error: code && INVITE_ERRORS.includes(code) ? code : "network" };
    }
    const r = data as { displayName: string; handle: string };
    return { ok: true, displayName: r.displayName, handle: r.handle };
  },

  async accept(invitationId: string): Promise<AcceptInvitationResult> {
    const { data, error } = await supabase().rpc("accept_group_invitation", { p_id: invitationId });
    await fetchNotifications();
    if (error) {
      const code = dbErrorCode(error);
      const known = ACCEPT_ERRORS.find((c) => c === code);
      return { ok: false, error: known ?? "network" };
    }
    await refreshRemote();
    return { ok: true, slug: (data as { slug: string }).slug };
  },

  async decline(invitationId: string): Promise<{ ok: boolean }> {
    const { error } = await supabase().rpc("decline_group_invitation", { p_id: invitationId });
    await fetchNotifications();
    return { ok: !error };
  },
};
