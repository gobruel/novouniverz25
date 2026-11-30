import "server-only";
/** Perfil público da pessoa no Last.fm (user.getInfo): nome real e foto. */
import { bestImage } from "@/domain/lastfm-week";
import type { LastfmClient, LastfmResult } from "./client";

interface UserInfoResponse {
  user: { name: string; realname?: string; image?: { "#text"?: string; size?: string }[] };
}

export interface LastfmUserInfo {
  username: string;
  realName: string | null;
  imageUrl: string | null;
}

export async function getLastfmUserInfo(client: LastfmClient, username: string): Promise<LastfmResult<LastfmUserInfo>> {
  const r = await client.call<UserInfoResponse>("user.getInfo", { user: username });
  if (!r.ok) return r;
  const u = r.data.user;
  return { ok: true, data: { username: u.name, realName: u.realname?.trim() || null, imageUrl: bestImage(u.image) } };
}
