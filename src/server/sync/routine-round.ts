import "server-only";
/**
 * Uma rodada da rotina do Last.fm dentro do limite de tempo da Vercel
 * (usada por /api/sync/rotina). Se a fila não esvaziou no prazo, ou sobrou
 * artista sem gênero, `more` pede outra rodada.
 */
import { DeezerArtistImages } from "@/server/images/deezer";
import { fillArtistGenres } from "@/server/lastfm/artist-genres";
import { lastfmClient } from "@/server/lastfm/client";
import { supabaseAdmin } from "@/server/supabase-admin";
import { runRoutine } from "@/server/sync/routine";
import { SupabaseRoutineStore } from "@/server/sync/supabase-routine-store";
import { SupabaseSyncStore } from "@/server/sync/supabase-store";
import { SyncWorker, historyStartFromEnv } from "@/server/sync/worker";

/** Prazo de trabalho de uma rodada (a função tem 300 s; sobra folga para gravar e chamar a próxima). */
export const ROUND_MS = 240_000;

export function routineConfigured(): boolean {
  return Boolean(supabaseAdmin() && process.env.LASTFM_API_KEY);
}

export async function runRoutineRound() {
  const admin = supabaseAdmin();
  if (!admin) throw new Error("sem chave do Supabase");
  const store = new SupabaseSyncStore(admin);
  const client = lastfmClient();
  const worker = new SyncWorker({
    store,
    client,
    images: new DeezerArtistImages(),
    historyStart: historyStartFromEnv(),
    log: (m) => console.log(`[sync] ${m}`),
  });
  const deadline = Date.now() + ROUND_MS;
  const report = await runRoutine({
    store: new SupabaseRoutineStore(admin),
    processQueue: (d) => worker.runUntilEmpty(d),
    fillImages: (d) => worker.fillMissingArtistImages(100, d),
    fillGenres: (d) => fillArtistGenres({ client, store, limit: 60, deadline: d }),
    deadline,
    log: (m) => console.log(`[rotina] ${m}`),
  });
  const more = (Date.now() >= deadline && report.jobs > 0) || report.genresPending === true;
  return { ...report, more };
}
