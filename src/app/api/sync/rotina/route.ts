/**
 * Rotina semanal do Last.fm. Quem chama: o agendador da Vercel uma vez por
 * dia (vercel.json, perto da 00h05 de Brasília; na sexta, abre a semana) e o
 * próprio app sob demanda (conectar o Last.fm, "Tentar novamente"). Se a fila
 * não esvaziar no limite de tempo (ou sobrar artista sem gênero), chama a si
 * mesma de novo até acabar.
 * Idempotente: abre a semana que acabou, processa a fila, procura fotos,
 * aplica o prazo de 48 h, grava e congela os charts e fecha a semana.
 * Protegida por "Authorization: Bearer <CRON_SECRET>" (ou SYNC_CRON_SECRET).
 */
import { timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { DeezerArtistImages } from "@/server/images/deezer";
import { fillArtistGenres } from "@/server/lastfm/artist-genres";
import { lastfmClient } from "@/server/lastfm/client";
import { supabaseAdmin } from "@/server/supabase-admin";
import { runRoutine } from "@/server/sync/routine";
import { SupabaseRoutineStore } from "@/server/sync/supabase-routine-store";
import { SupabaseSyncStore } from "@/server/sync/supabase-store";
import { cronSecret, wakeSync } from "@/server/sync/trigger";
import { SyncWorker, historyStartFromEnv } from "@/server/sync/worker";

export const maxDuration = 300;

function authorized(request: Request): boolean {
  const secret = cronSecret();
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (secret.length < 16 || given.length !== secret.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(secret));
}

async function handle(request: Request) {
  if (!authorized(request)) return Response.json({ error: "not-authorized" }, { status: 401 });
  const admin = supabaseAdmin();
  if (!admin || !process.env.LASTFM_API_KEY) return Response.json({ error: "not-configured" }, { status: 503 });

  const store = new SupabaseSyncStore(admin);
  const client = lastfmClient();
  const worker = new SyncWorker({
    store,
    client,
    images: new DeezerArtistImages(),
    historyStart: historyStartFromEnv(),
    log: (m) => console.log(`[sync] ${m}`),
  });
  const deadline = Date.now() + 240_000;
  const report = await runRoutine({
    store: new SupabaseRoutineStore(admin),
    processQueue: (d) => worker.runUntilEmpty(d),
    fillImages: (d) => worker.fillMissingArtistImages(100, d),
    fillGenres: (d) => fillArtistGenres({ client, store, limit: 60, deadline: d }),
    deadline,
    log: (m) => console.log(`[rotina] ${m}`),
  });
  // Acabou o tempo com trabalho na fila ou artista sem gênero: mais uma rodada, até acabar.
  const more = (Date.now() >= deadline && report.jobs > 0) || report.genresPending === true;
  if (more) after(wakeSync);
  return Response.json({ ...report, more }, { headers: { "Cache-Control": "no-store" } });
}

export const GET = handle;
export const POST = handle;
