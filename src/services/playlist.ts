/** Pede ao servidor a playlist no Spotify (grupo, perfil ou especial); cria ou renova e devolve o link. */
import { supabase } from "@/lib/supabase";

/** O que a tela manda: o chart que a pessoa está vendo (ids das músicas, em ordem). */
export type PlaylistPayload =
  | { kind: "grupo"; groupId: string; weekId: string; itemIds: string[] }
  | { kind: "perfil"; userId: string; weekId: string; itemIds: string[] }
  | { kind: "especial"; groupId: string; periodId: string; name: string; range: string; itemIds: string[] };

export type PlaylistResponse =
  | { ok: true; url: string; trackCount: number; foundCount: number; missing: { name: string; artist: string | null }[] }
  | { ok: false; error: string };

export async function openPlaylist(payload: PlaylistPayload): Promise<PlaylistResponse> {
  try {
    const { data } = await supabase().auth.getSession();
    const res = await fetch("/api/playlist", {
      method: "POST",
      headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!res.ok || typeof body?.url !== "string") return { ok: false, error: typeof body?.error === "string" ? body.error : "failed" };
    return {
      ok: true,
      url: body.url,
      trackCount: Number(body.trackCount ?? 0),
      foundCount: Number(body.foundCount ?? 0),
      missing: Array.isArray(body.missing) ? (body.missing as { name: string; artist: string | null }[]) : [],
    };
  } catch {
    return { ok: false, error: "network" };
  }
}
