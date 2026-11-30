/**
 * Acorda a fila do Last.fm depois de uma ação da pessoa ("Tentar novamente").
 * Só para quem está logado e no máximo um pedido por minuto por pessoa (o banco
 * guarda o último, em claim_sync_wake). A rotina é idempotente e respeita o ritmo da fila.
 */
import { after } from "next/server";
import { supabaseAdmin, userIdFromRequest } from "@/server/supabase-admin";
import { wakeSync } from "@/server/sync/trigger";

/** Intervalo mínimo entre dois pedidos da mesma pessoa. */
const WAKE_INTERVAL_SECONDS = 60;

export async function POST(request: Request) {
  const admin = supabaseAdmin();
  if (!admin) return Response.json({ error: "not-configured" }, { status: 503 });
  const userId = await userIdFromRequest(admin, request);
  if (!userId) return Response.json({ error: "not-authenticated" }, { status: 401 });
  const { data, error } = await admin.rpc("claim_sync_wake", { p_user: userId, p_interval_seconds: WAKE_INTERVAL_SECONDS });
  if (error) {
    console.error(`[acordar] claim_sync_wake: ${error.message}`);
    return Response.json({ error: "failed" }, { status: 500 });
  }
  if (!data) return Response.json({ error: "too-soon" }, { status: 429 });
  console.log("[acordar] aceito");
  after(wakeSync);
  return Response.json({ ok: true });
}
