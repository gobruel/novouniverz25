/**
 * SÓ NO PROJETO DE TESTE: liga perfis públicos do Last.fm a contas de teste,
 * sem a autorização (que só a dona do perfil pode dar), e busca o histórico.
 * Serve para ver o app com dados reais (prioridades › teste com perfis reais).
 *
 * Uso: npm run lastfm:ligar-teste -- perfil1 perfil2 …
 * Sem nomes, usa os perfis de lastfm-teste/grupo.local.json.
 * Cada perfil vira a conta <usuário>@univer25.test, com a senha das contas de
 * teste (TEST_ACCOUNT_PASSWORD no .env), @ = usuário do Last.fm e a foto de lá.
 * O histórico segue SYNC_HISTORY_WEEKS (ex.: 5) ou, sem ele, desde 03/01/2025.
 * Sem sessão do Last.fm, a busca usa só a chave da API (perfil público).
 */
import { readFileSync } from "node:fs";
import { suggestHandleFromLastfm } from "../src/domain/profile-rules";
import { DeezerArtistImages } from "../src/server/images/deezer";
import { lastfmClient } from "../src/server/lastfm/client";
import { getLastfmUserInfo } from "../src/server/lastfm/user-info";
import { supabaseAdmin } from "../src/server/supabase-admin";
import { SupabaseSyncStore } from "../src/server/sync/supabase-store";
import type { SyncJob } from "../src/server/sync/store";
import { SyncWorker, historyStartFromEnv } from "../src/server/sync/worker";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const testRef = process.env.SUPABASE_TEST_PROJECT_REF ?? "";
const admin = supabaseAdmin();
if (!admin || !testRef || !url.includes(`${testRef}.supabase.co`)) {
  console.error("Este script só roda no projeto de TESTE (SUPABASE_TEST_PROJECT_REF no .env). Nada foi feito.");
  process.exit(1);
}

const password = process.env.TEST_ACCOUNT_PASSWORD ?? "";
if (password.length < 8) {
  console.error("Defina TEST_ACCOUNT_PASSWORD (8+ caracteres) no .env. Nada foi feito.");
  process.exit(1);
}

const args = process.argv.slice(2);
const usernames: string[] = args.length ? args : JSON.parse(readFileSync("lastfm-teste/grupo.local.json", "utf8")).perfis;
const client = lastfmClient();
const historyStart = historyStartFromEnv();
const store = new SupabaseSyncStore(admin);
console.log(`Histórico desde ${historyStart}.`);

async function ensureAccount(username: string): Promise<string> {
  const email = `${username.toLowerCase()}@univer25.test`;
  const users = (await admin!.auth.admin.listUsers({ perPage: 1000 })).data.users;
  const existing = users.find((u) => u.email === email);
  if (existing) return existing.id;
  const created = await admin!.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { age_confirmed: true },
  });
  if (created.error) throw new Error(`criar ${email}: ${created.error.message}`);
  const info = await getLastfmUserInfo(client, username);
  const profile = await admin!
    .from("profiles")
    .update({
      display_name: (info.ok ? info.data.realName : null) ?? username,
      handle: suggestHandleFromLastfm(username),
      avatar_url: info.ok ? info.data.imageUrl : null,
    })
    .eq("id", created.data.user.id);
  if (profile.error) console.warn(`perfil de ${username}: ${profile.error.message} (nome/@ ficaram os automáticos)`);
  return created.data.user.id;
}

for (const username of usernames) {
  const userId = await ensureAccount(username);
  const link = await admin.from("lastfm_connections").upsert({ user_id: userId, username }, { onConflict: "user_id" });
  if (link.error) throw new Error(`ligar ${username}: ${link.error.message}`);
  await admin.from("sync_state").upsert({ user_id: userId, status: "syncing", last_attempt_at: new Date().toISOString() }, { onConflict: "user_id" });

  // Trabalho só deste script (não passa pela fila do banco); o estado é fechado aqui.
  let finished: string = "done";
  const once: SyncJob = { id: -1, userId, kind: "backfill", weekId: null, attempts: 1 };
  let given = false;
  const worker = new SyncWorker({
    store: {
      ...store,
      claimJob: async () => (given ? null : ((given = true), once)),
      finishJob: async (_id, r) => {
        finished = "code" in r ? `${r.outcome} ${r.code}` : r.outcome;
      },
      setProgress: (u, d, t) => store.setProgress(u, d, t),
      linkOf: (u) => store.linkOf(u),
      savedWeeks: (u) => store.savedWeeks(u),
      userRankings: (u) => store.userRankings(u),
      loadCatalog: () => store.loadCatalog(),
      saveCatalog: (c) => store.saveCatalog(c),
      saveImage: (i, u) => store.saveImage(i, u),
      artistsWithoutImage: (l) => store.artistsWithoutImage(l),
      saveWeek: (u, f, r) => store.saveWeek(u, f, r),
    },
    client,
    images: new DeezerArtistImages(),
    historyStart,
  });
  await worker.runUntilEmpty();
  const ok = finished === "done";
  await admin
    .from("sync_state")
    .update({
      status: ok ? "ok" : "error",
      failure_kind: ok ? null : finished.startsWith("failed") ? "permanent" : "temporary",
      last_success_at: ok ? new Date().toISOString() : undefined,
      progress_done: null,
      progress_total: null,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);
  console.log(`${username}: conta ${username.toLowerCase()}@univer25.test, histórico ${finished}.`);
}
console.log(`${client.requests} requisições ao Last.fm.`);
