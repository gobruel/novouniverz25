/** Configuração › Privacidade: os 4 interruptores (regras › Social da Fase 3 › Privacidade do perfil). */
import { refreshParts } from "@/data/remote-store";
import type { PrivacySettings } from "@/domain/privacy-rules";
import { supabase } from "@/lib/supabase";

export const privacyService = {
  async update(p: PrivacySettings): Promise<{ ok: boolean }> {
    const { error } = await supabase().rpc("update_privacy", {
      p_show_top: p.showTopInPreview,
      p_friend_requests: p.friendRequests,
      p_in_suggestions: p.inSuggestions,
      p_group_invites: p.groupInvites,
    });
    await refreshParts(["privacy"]);
    return { ok: !error };
  },
};
