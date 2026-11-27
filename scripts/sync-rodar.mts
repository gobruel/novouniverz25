/**
 * Roda a fila de sincronização do Last.fm até não haver trabalho pronto.
 * Uso: npm run sync:rodar
 * No projeto de teste, SYNC_HISTORY_WEEKS=5 (no .env ou no ambiente) busca só
 * as últimas 5 semanas em vez de desde 03/01/2025.
 * A rotina automática (agendada no servidor) entra na parte 5.
 */
import { DeezerArtistImages } from "../src/server/images/deezer";
import { lastfmClient } from "../src/server/lastfm/client";
import { supabaseAdmin } from "../src/server/supabase-admin";
import { SupabaseSyncStore } from "../src/server/sync/supabase-store";
import { SyncWorker, historyStartFromEnv } from "../src/server/sync/worker";

const admin = supabaseAdmin();
if (!admin) {
  console.error("Faltam NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}
const historyStart = historyStartFromEnv();
const client = lastfmClient();
console.log(`Fila do Last.fm: histórico desde ${historyStart}.`);
const t0 = Date.now();
const worker = new SyncWorker({
  store: new SupabaseSyncStore(admin),
  client,
  images: new DeezerArtistImages(),
  historyStart,
  log: (m) => console.log(m),
});
const n = await worker.runUntilEmpty();
console.log(`${n} trabalho(s), ${client.requests} requisição(ões) ao Last.fm, ${Math.round((Date.now() - t0) / 1000)} s.`);
