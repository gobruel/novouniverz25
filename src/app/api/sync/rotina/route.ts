/**
 * Rotina semanal do Last.fm, para ser chamada de tempos em tempos por um
 * agendador (ex.: a cada 5 min, pelo agendador do Supabase ou da hospedagem).
 * Idempotente: abre a semana que acabou, processa a fila até ~50 s, aplica o
 * prazo de 48 h, grava e congela os charts dos grupos iniciados e fecha a semana.
 * Protegida por "Authorization: Bearer <SYNC_CRON_SECRET>".
 */
import { timingSafeEqual } from "node:crypto";
import { DeezerArtistImages } from "@/server/images/deezer";
import { lastfmClient } from "@/server/lastfm/client";
import { supabaseAdmin } from "@/server/supabase-admin";
import { runRoutine } from "@/server/sync/routine";
import { SupabaseRoutineStore } from "@/server/sync/supabase-routine-store";
import { SupabaseSyncStore } from "@/server/sync/supabase-store";
import { SyncWorker, historyStartFromEnv } from "@/server/sync/worker";

export const maxDuration = 60;

function authorized(request: Request): boolean {
  const secret = process.env.SYNC_CRON_SECRET ?? "";
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (secret.length < 16 || given.length !== secret.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(secret));
}

async function handle(request: Request) {
  if (!authorized(request)) return Response.json({ error: "not-authorized" }, { status: 401 });
  const admin = supabaseAdmin();
  if (!admin || !process.env.LASTFM_API_KEY) return Response.json({ error: "not-configured" }, { status: 503 });

  const worker = new SyncWorker({
    store: new SupabaseSyncStore(admin),
    client: lastfmClient(),
    images: new DeezerArtistImages(),
    historyStart: historyStartFromEnv(),
    log: (m) => console.log(`[sync] ${m}`),
  });
  const report = await runRoutine({
    store: new SupabaseRoutineStore(admin),
    processQueue: (deadline) => worker.runUntilEmpty(deadline),
    fillImages: (deadline) => worker.fillMissingArtistImages(100, deadline),
    deadline: Date.now() + 45_000,
    log: (m) => console.log(`[rotina] ${m}`),
  });
  return Response.json(report, { headers: { "Cache-Control": "no-store" } });
}

export const GET = handle;
export const POST = handle;
