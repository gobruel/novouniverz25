/**
 * Acorda a fila do Last.fm depois de uma ação da pessoa ("Tentar novamente").
 * Só para quem está logado; a rotina é idempotente e respeita o ritmo da fila.
 */
import { after } from "next/server";
import { supabaseAdmin, userIdFromRequest } from "@/server/supabase-admin";
import { wakeSync } from "@/server/sync/trigger";

export async function POST(request: Request) {
  const admin = supabaseAdmin();
  if (!admin) return Response.json({ error: "not-configured" }, { status: 503 });
  if (!(await userIdFromRequest(admin, request))) return Response.json({ error: "not-authenticated" }, { status: 401 });
  after(wakeSync);
  return Response.json({ ok: true });
}
