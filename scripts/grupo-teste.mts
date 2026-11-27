/**
 * SÓ NO PROJETO DE TESTE: cria (ou recria) um grupo iniciado com contas ligadas
 * pelo lastfm:ligar-teste, para ver o chart do grupo com dados reais.
 *
 * Uso: npm run grupo:teste -- <sexta inicial> <usuário admin> <usuário> …
 * Ex.: npm run grupo:teste -- 2026-10-23 sunpyre venuskimura Pocpisadeira PedroFigueiroa
 * O grupo se chama "Teste Last.fm" (/grupo/teste-lastfm), Top 10, iniciado,
 * com todos entrando antes da data inicial (contam desde ela). Recriar apaga os
 * charts congelados dele; depois rode `npm run sync:rotina` para gravá-los.
 */
import { supabaseAdmin } from "../src/server/supabase-admin";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const testRef = process.env.SUPABASE_TEST_PROJECT_REF ?? "";
const admin = supabaseAdmin();
if (!admin || !testRef || !url.includes(`${testRef}.supabase.co`)) {
  console.error("Este script só roda no projeto de TESTE (SUPABASE_TEST_PROJECT_REF no .env). Nada foi feito.");
  process.exit(1);
}

const [start, ...usernames] = process.argv.slice(2);
if (!/^\d{4}-\d{2}-\d{2}$/.test(start ?? "") || new Date(`${start}T12:00:00Z`).getUTCDay() !== 5 || usernames.length === 0) {
  console.error("Uso: npm run grupo:teste -- <sexta AAAA-MM-DD> <usuário admin> <usuário> …");
  process.exit(1);
}

const users = (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users;
const ids = usernames.map((u) => {
  const found = users.find((x) => x.email === `${u.toLowerCase()}@univer25.test`);
  if (!found) throw new Error(`Conta ${u.toLowerCase()}@univer25.test não existe (rode lastfm:ligar-teste antes).`);
  return found.id;
});

const slug = "teste-lastfm";
// Apagar o grupo é o único jeito de tirar charts congelados.
await admin.from("groups").delete().eq("slug", slug);
const joinedAt = new Date(new Date(`${start}T00:00:00-03:00`).getTime() - 86_400_000).toISOString();
const { data: group, error } = await admin
  .from("groups")
  .insert({
    slug,
    name: "Teste Last.fm",
    tagline: "Quatro perfis reais, cinco semanas",
    chart_size: 10,
    start_date: start,
    status: "started",
    started_at: joinedAt,
    entries_open: false,
    created_by: ids[0],
    created_at: joinedAt,
  })
  .select("id")
  .single();
if (error) throw new Error(`grupo: ${error.message}`);

const code = `TEST-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
const inv = await admin.from("group_invites").insert({ group_id: group.id, code });
if (inv.error) throw new Error(`convite: ${inv.error.message}`);
const mem = await admin
  .from("group_members")
  .insert(ids.map((user_id, i) => ({ group_id: group.id, user_id, role: i === 0 ? "admin" : "member", joined_at: joinedAt })));
if (mem.error) throw new Error(`membros: ${mem.error.message}`);
for (const id of ids) await admin.from("user_preferences").upsert({ user_id: id, primary_group_id: group.id }, { onConflict: "user_id" });

console.log(`Grupo "Teste Last.fm" (/grupo/${slug}) criado, iniciado, desde ${start}, com ${usernames.join(", ")}.`);
console.log("Agora: npm run sync:rotina (grava e congela os charts).");
