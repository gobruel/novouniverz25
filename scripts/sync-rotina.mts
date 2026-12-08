/**
 * Roda a rotina semanal uma vez, sem limite de tempo (a mesma da rota
 * /api/sync/rotina): abre a semana que acabou, processa a fila inteira, aplica
 * o prazo de 48 h, grava e congela os charts dos grupos iniciados e fecha a semana.
 * Uso: npm run sync:rotina   (SYNC_HISTORY_WEEKS=5 vale no projeto de teste)
 */
import { LASTFM_SYNC_PAUSED } from "../src/domain/constants";
import { DeezerArtistImages } from "../src/server/images/deezer";
import { fillArtistGenres } from "../src/server/lastfm/artist-genres";
import { lastfmClient } from "../src/server/lastfm/client";
import { supabaseAdmin } from "../src/server/supabase-admin";
import { runRoutine } from "../src/server/sync/routine";
import { SupabaseRoutineStore } from "../src/server/sync/supabase-routine-store";
import { SupabaseSyncStore } from "../src/server/sync/supabase-store";
import { SyncWorker, historyStartFromEnv } from "../src/server/sync/worker";

if (LASTFM_SYNC_PAUSED) {
  console.error("Sincronização do Last.fm parada (LASTFM_SYNC_PAUSED em src/domain/constants.ts).");
  process.exit(1);
}
const admin = supabaseAdmin();
if (!admin) {
  console.error("Faltam NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}
const client = lastfmClient();
const store = new SupabaseSyncStore(admin);
const worker = new SyncWorker({
  store,
  client,
  images: new DeezerArtistImages(),
  historyStart: historyStartFromEnv(),
  log: (m) => console.log(m),
});
const t0 = Date.now();
const report = await runRoutine({
  store: new SupabaseRoutineStore(admin),
  processQueue: () => worker.runUntilEmpty(),
  fillImages: () => worker.fillMissingArtistImages(1000),
  fillGenres: () => fillArtistGenres({ client, store, limit: 1000 }),
  log: (m) => console.log(m),
});
console.log(JSON.stringify(report));
console.log(`${client.requests} requisição(ões) ao Last.fm, ${Math.round((Date.now() - t0) / 1000)} s.`);
