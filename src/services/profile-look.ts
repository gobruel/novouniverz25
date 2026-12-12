/** Configuração › Personalização: grava capa, cor de destaque e música do perfil. */
import { refreshParts } from "@/data/remote-store";
import type { ProfileLook } from "@/domain/types";
import { supabase } from "@/lib/supabase";

export const profileLookService = {
  async update(look: ProfileLook): Promise<{ ok: boolean }> {
    const { error } = await supabase().rpc("update_profile_look", {
      p_cover: look.cover,
      p_accent: look.accent,
      p_track_name: look.track?.name ?? null,
      p_track_artist: look.track?.artist ?? null,
      p_track_image_url: look.track?.imageUrl?.startsWith("https://") ? look.track.imageUrl : null,
    });
    await refreshParts(["profiles"]);
    return { ok: !error };
  },
};
