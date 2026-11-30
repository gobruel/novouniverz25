import "server-only";
/** Troca o token da autorização pela sessão do Last.fm (auth.getSession, assinado). */
import type { LastfmClient, LastfmResult } from "./client";

interface SessionResponse {
  session: { name: string; key: string; subscriber?: number };
}

export async function getLastfmSession(
  client: LastfmClient,
  token: string,
): Promise<LastfmResult<{ username: string; sessionKey: string }>> {
  const r = await client.call<SessionResponse>("auth.getSession", { token }, true);
  if (!r.ok) return r;
  const s = r.data.session;
  if (!s?.name || !s?.key) return { ok: false, error: { kind: "temporary", code: "resposta", message: "Sessão sem nome ou chave." } };
  return { ok: true, data: { username: s.name, sessionKey: s.key } };
}
