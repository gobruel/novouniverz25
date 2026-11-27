/**
 * Coloca a fixture da Parte A no projeto de TESTE do Supabase (npm run db:semear),
 * para as telas terem grupos, membros, amizades e charts com login de verdade.
 *
 * - Pode rodar de novo: atualiza o que já existe e refaz membros, amizades e rankings.
 * - Contas: os e-mails da fixture (domínio reservado .test) com a senha de teste de
 *   src/data/fixtures/accounts.ts. Não servem para nada fora do projeto de teste.
 * - Os IDs da fixture ("u-gabriel") viram UUIDs fixos, sempre os mesmos.
 * - Os rankings são gravados como o servidor fará com o Last.fm; o chart dos
 *   grupos continua calculado pelo motor no navegador.
 */
import { createHash } from "node:crypto";
import { mockAccounts } from "@/data/fixtures/accounts";
import { friendships } from "@/data/fixtures/friendships";
import { groups } from "@/data/fixtures/groups";
import { itemAliases, items } from "@/data/fixtures/items";
import { syncFailures, userWeeklyRankings } from "@/data/fixtures/rankings";
import { users } from "@/data/fixtures/users";
import { weeks } from "@/data/fixtures/weeks";
import { normalizeName } from "@/domain/item-identity";
import { admin } from "./ambiente-de-teste.mjs";
import type { SupabaseClient } from "@supabase/supabase-js";

const db = admin as SupabaseClient;
const PASSWORD = mockAccounts[0].password;

/** UUID fixo a partir do ID da fixture. */
function uuid(fixtureId: string) {
  const h = createHash("sha1").update(`univer25:${fixtureId}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
const dateOf = (weekId: string) => weekId.replace(/^w-/, "");

async function must(label: string, p: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await p;
  if (error) throw new Error(`${label}: ${error.message}`);
}

const userIds = users.map((u) => uuid(u.id));
const groupIds = groups.map((g) => uuid(g.id));

// ---------- Contas e perfis ----------

console.log(`Contas (${users.length})…`);
const { data: existing } = await db.auth.admin.listUsers({ perPage: 1000 });
const existingIds = new Set(existing.users.map((u) => u.id));

for (const u of users) {
  const id = uuid(u.id);
  if (u.removed) {
    // Conta apagada: só o perfil "Usuário removido", sem login.
    await must("perfil removido", db.from("profiles").upsert({ id, handle: null, display_name: "Usuário removido", avatar_color: "#5c5c66", removed_at: "2026-10-31T10:00:00-03:00" }));
    continue;
  }
  const email = u.email ?? `${u.id.replace(/^u-/, "")}@univer25.test`;
  if (existingIds.has(id)) {
    await must("atualizar conta", db.auth.admin.updateUserById(id, { email, password: PASSWORD, email_confirm: true }));
  } else {
    await must(
      `criar ${email}`,
      db.auth.admin.createUser({ id, email, password: PASSWORD, email_confirm: true, user_metadata: { age_confirmed: true } }),
    );
  }
  await must("perfil", db.from("profiles").update({ handle: u.handle, display_name: u.displayName, avatar_color: u.avatarColor, avatar_url: u.avatarUrl ?? null }).eq("id", id));
  if (u.memberSince) await must("membro desde", db.from("profile_details").update({ member_since: u.memberSince }).eq("user_id", id));

  // Last.fm e sincronização como a fixture descreve (sem chamar o Last.fm).
  await db.from("lastfm_connections").delete().eq("user_id", id);
  await db.from("sync_state").delete().eq("user_id", id);
  await db.from("sync_error_details").delete().eq("user_id", id);
  const lf = u.lastfm;
  if (lf.status !== "disconnected") {
    // Usuários inventados: nunca buscar no Last.fm (podem existir de verdade).
    await must("lastfm", db.from("lastfm_connections").insert({ user_id: id, username: lf.username, sync_enabled: false }));
    await must(
      "sync",
      db.from("sync_state").insert({
        user_id: id,
        status: lf.status === "connected" ? "ok" : lf.status === "syncing" ? "syncing" : "error",
        failure_kind: lf.status === "error" ? lf.failure : null,
        last_success_at: lf.lastSyncAt ?? null,
      }),
    );
    if (lf.status === "error") await must("erro", db.from("sync_error_details").insert({ user_id: id, message: lf.message }));
  }
}

// ---------- Semanas, itens e rankings ----------

console.log(`Semanas (${weeks.length}), itens (${items.length}) e rankings (${userWeeklyRankings.length})…`);
await must(
  "semanas",
  db.from("weeks").upsert(
    weeks.map((w) => {
      const d = dateOf(w.id);
      const [y, m, day] = d.split("-").map(Number);
      const next = new Date(Date.UTC(y, m - 1, day + 7)).toISOString().slice(0, 10);
      return { id: d, start_at: `${d}T00:00:00-03:00`, end_at: `${next}T00:00:00-03:00`, status: "closed", closed_at: `${next}T06:00:00-03:00` };
    }),
  ),
);
await must("limpar rankings", db.from("user_weekly_rankings").delete().in("user_id", userIds));
await must(
  "itens",
  db.from("items").upsert(
    items.map((i) => ({
      id: uuid(i.id),
      category: i.category,
      name: i.name,
      artist_name: i.artistName ?? null,
      normalized_name: normalizeName(i.name) || i.name,
      normalized_artist: i.artistName ? normalizeName(i.artistName) : "",
      image_url: i.imageUrl ?? null,
    })),
  ),
);
const mbids = items.filter((i) => i.mbid).map((i) => ({ category: i.category, mbid: i.mbid!, item_id: uuid(i.id) }));
if (mbids.length) await must("mbids", db.from("item_mbids").upsert(mbids));
await must(
  "aliases",
  db.from("item_aliases").upsert(
    itemAliases.map((a) => ({ category: a.category, normalized_name: a.normalizedName, normalized_artist: a.normalizedArtist ?? "", item_id: uuid(a.itemId), source: "manual" })),
  ),
);

const headers = userWeeklyRankings.map((r) => ({ user_id: uuid(r.userId), week_id: dateOf(r.weekId), category: r.category, status: r.entries.length ? "ok" : "empty" }));
const failedRows = syncFailures.flatMap((f) =>
  (["artist", "track", "album"] as const).map((category) => ({ user_id: uuid(f.userId), week_id: dateOf(f.weekId), category, status: "failed", failure_kind: f.failure })),
);
const failedKeys = new Set(failedRows.map((r) => `${r.user_id}|${r.week_id}|${r.category}`));
await must("rankings", db.from("user_weekly_rankings").insert([...headers.filter((h) => !failedKeys.has(`${h.user_id}|${h.week_id}|${h.category}`)), ...failedRows]));
const entries = userWeeklyRankings
  .filter((r) => !failedKeys.has(`${uuid(r.userId)}|${dateOf(r.weekId)}|${r.category}`))
  .flatMap((r) => r.entries.map((e) => ({ user_id: uuid(r.userId), week_id: dateOf(r.weekId), category: r.category, item_id: uuid(e.itemId), position: e.position, plays: e.plays })));
for (let i = 0; i < entries.length; i += 500) await must("posições", db.from("user_ranking_entries").insert(entries.slice(i, i + 500)));

// ---------- Grupos e membros ----------

console.log(`Grupos (${groups.length})…`);
for (const g of groups) {
  const id = uuid(g.id);
  const admin = g.memberships.find((m) => m.role === "admin" && !m.leftAt);
  // Charts congelados pela rotina só saem apagando o grupo (os da semente mudam a cada semeadura).
  await must(`limpar grupo ${g.slug}`, db.from("groups").delete().eq("id", id));
  await must(
    `grupo ${g.slug}`,
    db.from("groups").upsert({
      id,
      slug: g.slug,
      name: g.name,
      tagline: g.tagline ?? null,
      chart_size: g.chartSize,
      start_date: g.startDate,
      policy: g.policy,
      status: g.status,
      started_at: g.startedAt ?? null,
      entries_open: g.entriesOpen,
      created_by: admin ? uuid(admin.userId) : null,
      created_at: g.createdAt,
      last_activity_at: new Date().toISOString(),
    }),
  );
  await must("convite", db.from("group_invites").upsert({ group_id: id, code: g.inviteCode }));
  await must("limpar membros", db.from("group_members").delete().eq("group_id", id));
  await must(
    "membros",
    db.from("group_members").insert(
      g.memberships.map((m) => ({
        group_id: id,
        user_id: uuid(m.userId),
        role: m.leftAt ? "member" : m.role,
        joined_at: m.joinedAt,
        counts_from_week: m.countsFromWeekId ? dateOf(m.countsFromWeekId) : null,
        left_at: m.leftAt ?? null,
        left_reason: m.leftAt ? (users.find((u) => u.id === m.userId)?.removed ? "account-deleted" : "left") : null,
      })),
    ),
  );
}

// ---------- Amizades e grupo principal ----------

console.log(`Amizades (${friendships.length})…`);
await must("limpar amizades", db.from("friendships").delete().in("requester_id", userIds));
await must("limpar amizades", db.from("friendships").delete().in("addressee_id", userIds));
await must(
  "amizades",
  db.from("friendships").insert(
    friendships.map((f) => ({
      requester_id: uuid(f.requesterId),
      addressee_id: uuid(f.addresseeId),
      status: f.status,
      created_at: f.createdAt,
      accepted_at: f.acceptedAt ?? null,
    })),
  ),
);
await must("grupo principal", db.from("user_preferences").update({ primary_group_id: uuid("g-univerzais") }).eq("user_id", uuid("u-gabriel")));

console.log(`\nPronto. ${users.filter((u) => !u.removed).length} contas de teste (senha em src/data/fixtures/accounts.ts), ${groupIds.length} grupos.`);
