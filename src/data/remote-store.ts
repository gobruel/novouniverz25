/**
 * Lê do Supabase tudo o que a pessoa logada pode ver (as regras de acesso do
 * banco decidem) e entrega ao banco em memória (data/store.ts).
 *
 * Depois de cada alteração (funções do banco), os serviços chamam refreshRemote().
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { StoredGroupChart } from "@/domain/stored-charts";
import type { Category, ChartListener, Friendship, Group, LastfmConnection, Movement, MusicItem, ProfileLook, User, UserWeeklyRanking, Week, WeekStats } from "@/domain/types";
import { weekFromFriday } from "@/domain/week-calendar";
import type { GenreId } from "@/domain/group-stats";
import type { FriendRequestsFrom, GroupInvitesFrom, PreviewTop, PrivacySettings } from "@/domain/privacy-rules";
import { supabase } from "@/lib/supabase";
import { getDb, getDbVersion, replaceDb, subscribeDb, type AppDb, type Blocks, type RankingIndexEntry, type SyncFailure } from "./store";
import { draftChartPairs, rankingSlices, splitPairs, type Pair, type Slices } from "./ranking-slices";
import { clearCachedDb, loadCachedDb, saveCachedDbSoon } from "./device-cache";

// ---------- Linhas do banco ----------

interface ProfileRow { id: string; handle: string | null; display_name: string; avatar_color: string; avatar_url: string | null; removed_at: string | null }
interface DetailsRow {
  user_id: string; member_since: string; cover: string | null; accent: string | null;
  track_name: string | null; track_artist: string | null; track_image_url: string | null;
}
interface PrivacyRow {
  user_id: string; show_top_in_preview: boolean; friend_requests: FriendRequestsFrom; in_suggestions: boolean; group_invites: GroupInvitesFrom;
}
/** Resposta de get_profile_preview. */
interface PreviewRpc {
  id: string; handle: string; displayName: string; avatarColor: string; avatarUrl: string | null;
  friendRequests: FriendRequestsFrom; groupInvites: GroupInvitesFrom; top: PreviewTop | null;
}
interface LastfmRow { user_id: string; username: string; connected_at: string }
interface SyncRow {
  user_id: string; status: string; failure_kind: "temporary" | "permanent" | null; last_success_at: string | null;
  last_attempt_at: string | null; next_retry_at: string | null; progress_done: number | null; progress_total: number | null;
}
interface SyncErrorRow { user_id: string; message: string | null }
interface FriendshipRow { id: string; requester_id: string; addressee_id: string; status: "pending" | "accepted"; created_at: string; accepted_at: string | null }
interface PrefsRow { user_id: string; primary_group_id: string | null }
interface GroupRow {
  id: string; slug: string; name: string; tagline: string | null; chart_size: 10 | 15 | 25; start_date: string;
  policy: "next-full-week"; status: "draft" | "started"; started_at: string | null; entries_open: boolean; created_at: string;
}
interface MemberRow { group_id: string; user_id: string; role: "admin" | "member"; joined_at: string; counts_from_week: string | null; left_at: string | null }
interface InviteRow { group_id: string; code: string }
interface WeekRow { id: string; status: "closed" | "closing" }
interface RankingRow { user_id: string; week_id: string; category: Category; status: "ok" | "empty" | "failed"; failure_kind: "temporary" | "permanent" | null }
interface EntryRow { user_id: string; week_id: string; category: Category; item_id: string; position: number; plays: number }
interface ItemRow { id: string; category: Category; name: string; artist_name: string | null; image_url: string | null; genre: GenreId | null }

const PAGE = 1000;

/** Lê a tabela inteira (o Supabase devolve no máximo 1000 linhas por vez). */
async function selectAll<T>(sb: SupabaseClient, table: string, columns: string, filter?: (q: any) => any): Promise<T[]> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    let q = sb.from(table).select(columns).range(from, from + PAGE - 1);
    if (filter) q = filter(q);
    const { data, error } = await q;
    if (error) throw error;
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGE) return rows;
  }
}

// ---------- O que carregar dos rankings ----------

/** Semanas por pedido: 12 × 75 linhas (25 × 3 categorias) cabem numa página de 1000. */
const WEEKS_PER_REQUEST = 12;

async function loadEntries(sb: SupabaseClient, slices: Slices, weeksWithData: Map<string, string[]>): Promise<EntryRow[]> {
  const cols = "user_id, week_id, category, item_id, position, plays";
  const order = (q: any) => q.order("week_id").order("category").order("item_id"); // eslint-disable-line @typescript-eslint/no-explicit-any
  // "all" vira as semanas com dados da pessoa, em blocos pedidos ao mesmo tempo
  // (antes: páginas de 1000 linhas uma depois da outra, ~2,4 s com 99 semanas).
  const jobs = [...slices].flatMap(([user, weeks]) => {
    const list = weeks === "all" ? (weeksWithData.get(user) ?? []) : [...weeks];
    const chunks: string[][] = [];
    for (let i = 0; i < list.length; i += WEEKS_PER_REQUEST) chunks.push(list.slice(i, i + WEEKS_PER_REQUEST));
    return chunks.map((chunk) => () =>
      selectAll<EntryRow>(sb, "user_ranking_entries", cols, (q) => order(q.eq("user_id", user).in("week_id", chunk))),
    );
  });
  const out: EntryRow[] = [];
  for (let i = 0; i < jobs.length; i += 6) for (const rows of await Promise.all(jobs.slice(i, i + 6).map((j) => j()))) out.push(...rows);
  return out;
}

// ---------- Itens ----------

/**
 * Itens pelos IDs num pedido só (função items_by_ids; plano do tempo de
 * carregamento, etapa 2). Antes: lotes de 200 IDs na URL, até ~1 s no navegador.
 */
async function fetchItems(sb: SupabaseClient, ids: string[]): Promise<ItemRow[]> {
  if (ids.length === 0) return [];
  const { data, error } = await sb.rpc("items_by_ids", { p_ids: ids });
  if (error) throw error;
  return (data ?? []) as ItemRow[];
}

/** Marcas de tempo do carregamento ("u25:..." na Performance do navegador), para medir antes e depois. */
function mark(name: string) {
  if (typeof performance !== "undefined" && typeof performance.mark === "function") performance.mark(`u25:${name}`);
}

// ---------- Conversões ----------

interface ChartHeadRow { group_id: string; week_id: string; category: Category; status: string; stats: Partial<WeekStats> | null }
interface ChartEntryRow {
  group_id: string; week_id: string; category: Category; item_id: string; position: number; points: number | string; plays: number;
  movement: Movement; delta: number | null; peak: number; weeks_on_chart: number;
}
interface ChartListenerRow { group_id: string; week_id: string; category: Category; item_id: string; user_id: string; plays: number }
interface WeekMemberRow { group_id: string; week_id: string; user_id: string; had_data: boolean }

/** Charts gravados no formato do app (o Chart Run é montado depois, com as semanas em volta). */
function storedChartsOf(heads: ChartHeadRow[], entries: ChartEntryRow[], listeners: ChartListenerRow[], members: WeekMemberRow[]): StoredGroupChart[] {
  const key = (g: string, w: string, c?: string) => `${g}|${w}|${c ?? ""}`;
  const listenersBy = new Map<string, ChartListener[]>();
  for (const l of listeners) {
    const k = `${key(l.group_id, l.week_id, l.category)}|${l.item_id}`;
    listenersBy.set(k, [...(listenersBy.get(k) ?? []), { userId: l.user_id, plays: l.plays }]);
  }
  const entriesBy = new Map<string, StoredGroupChart["entries"]>();
  for (const e of entries) {
    const k = key(e.group_id, e.week_id, e.category);
    entriesBy.set(k, [
      ...(entriesBy.get(k) ?? []),
      {
        itemId: e.item_id,
        position: e.position,
        points: Number(e.points),
        plays: e.plays,
        movement: e.movement,
        ...(e.delta !== null ? { delta: e.delta } : {}),
        peak: e.peak,
        weeksOnChart: e.weeks_on_chart,
        listeners: (listenersBy.get(`${k}|${e.item_id}`) ?? []).sort((a, b) => b.plays - a.plays),
      },
    ]);
  }
  return heads
    .filter((h) => h.status === "closed")
    .map((h) => ({
      groupId: h.group_id,
      weekId: weekIdOf(h.week_id),
      category: h.category,
      entries: (entriesBy.get(key(h.group_id, h.week_id, h.category)) ?? []).sort((a, b) => a.position - b.position),
      stats: { debuts: 0, climbers: 0, dropouts: 0, totalPlays: 0, ...(h.stats ?? {}) },
      unavailableUserIds: members.filter((m) => m.group_id === h.group_id && m.week_id === h.week_id && !m.had_data).map((m) => m.user_id),
    }));
}

export const weekIdOf = (date: string) => `w-${date}`;

const weekFromDate = (date: string): Week => weekFromFriday(date);

function lastfmOf(conn: LastfmRow | undefined, sync: SyncRow | undefined, errorMessage: string | null | undefined): LastfmConnection {
  if (!conn) return { status: "disconnected" };
  const lastSyncAt = sync?.last_success_at ?? undefined;
  const progress =
    sync?.progress_total != null && sync.progress_total > 0 ? { done: sync.progress_done ?? 0, total: sync.progress_total } : undefined;
  if (sync?.status === "error") {
    return {
      status: "error",
      username: conn.username,
      lastSyncAt,
      failure: sync.failure_kind ?? "temporary",
      // O detalhe do erro é só do dono; os outros veem que falhou.
      message: errorMessage ?? "A sincronização falhou.",
      ...(sync.next_retry_at ? { nextRetryAt: sync.next_retry_at } : {}),
      ...(sync.last_attempt_at ? { lastAttemptAt: sync.last_attempt_at } : {}),
      ...(progress ? { progress } : {}),
    };
  }
  if (sync?.status === "queued" || sync?.status === "syncing") {
    return { status: "syncing", username: conn.username, lastSyncAt, queued: sync.status === "queued" && !progress, ...(progress ? { progress } : {}) };
  }
  return { status: "connected", username: conn.username, lastSyncAt: lastSyncAt ?? conn.connected_at };
}

function itemOf(i: ItemRow): MusicItem {
  return { id: i.id, category: i.category, name: i.name, ...(i.artist_name ? { artistName: i.artist_name } : {}), imageUrl: i.image_url, genre: i.genre };
}

function lookOf(d: DetailsRow): ProfileLook {
  return {
    cover: d.cover,
    accent: d.accent,
    track: d.track_name ? { name: d.track_name, artist: d.track_artist, imageUrl: d.track_image_url } : null,
  };
}

function userOf(p: ProfileRow, extra: Partial<User> = {}): User {
  return {
    id: p.id,
    displayName: p.display_name,
    handle: p.handle ?? "",
    avatarColor: p.avatar_color,
    avatarUrl: p.avatar_url,
    lastfm: { status: "disconnected" },
    ...(p.removed_at ? { removed: true } : {}),
    ...extra,
  };
}

// ---------- Prévias de quem não aparece no banco da pessoa ----------

/** Perfis abertos pelo @ (prévia pública) e grupos abertos pelo endereço sem acesso. */
const previews = new Map<string, User | null>();
const groupAccess = new Map<string, "member" | "private" | "missing">();
const pending = new Set<string>();

function privacyOf(r: PrivacyRow): PrivacySettings {
  return { showTopInPreview: r.show_top_in_preview, friendRequests: r.friend_requests, inSuggestions: r.in_suggestions, groupInvites: r.group_invites };
}

function extrasInto(db: AppDb): AppDb {
  const byId = new Map([...previews.values()].filter((u): u is User => Boolean(u)).map((u) => [u.id, u]));
  // Quem já está no banco ganha o que só a prévia traz (Top 1 e, se faltar, o que a pessoa permite).
  const users = db.users.map((u) => {
    const p = byId.get(u.id);
    byId.delete(u.id);
    return p ? { ...u, previewTop: p.previewTop, privacy: u.privacy ?? p.privacy } : u;
  });
  users.push(...byId.values());
  const slugs = new Set(db.groups.map((g) => g.slug));
  const groups = [...db.groups];
  for (const [slug, access] of groupAccess) {
    // Grupo que existe mas a pessoa não participa: só o suficiente para a tela "grupo privado".
    if (access === "private" && !slugs.has(slug)) groups.push(privateGroupStub(slug));
  }
  return { ...db, users, groups };
}

function privateGroupStub(slug: string): Group {
  return {
    id: `privado:${slug}`, name: "Grupo privado", slug, createdAt: "", startDate: "", chartSize: 10,
    policy: "next-full-week", status: "started", entriesOpen: false, inviteCode: "", memberships: [],
  };
}

/** O @ já foi procurado (ou já está no banco da pessoa)? Antes disso, "não encontrado" não é definitivo. */
export function isHandleResolved(handle: string) {
  const h = handle.replace(/^@+/, "").toLowerCase();
  return previews.has(h) || getDb().users.some((u) => !u.removed && u.handle.toLowerCase() === h);
}

/** O endereço do grupo já foi conferido (ou o grupo está no banco da pessoa)? */
export function isSlugResolved(slug: string) {
  return groupAccess.has(slug) || getDb().groups.some((g) => g.slug === slug);
}

/** Perfil pelo @ exato, para quem não aparece nas leituras normais (também sem login). */
export async function lookupHandle(handle: string) {
  const h = handle.replace(/^@+/, "").toLowerCase();
  const key = `@${h}`;
  // Busca uma vez por @, mesmo para quem já está no banco: só a prévia traz o Top 1 público.
  if (previews.has(h) || pending.has(key)) return;
  pending.add(key);
  const { data } = (await supabase().rpc("get_profile_preview", { p_handle: h })) as { data: PreviewRpc | null };
  previews.set(
    h,
    data
      ? userOf(
          { id: data.id, handle: data.handle, display_name: data.displayName, avatar_color: data.avatarColor, avatar_url: data.avatarUrl, removed_at: null },
          { privacy: { friendRequests: data.friendRequests, groupInvites: data.groupInvites }, previewTop: data.top },
        )
      : null,
  );
  pending.delete(key);
  replaceDb(extrasInto(getDb()));
}

/** Diferencia "grupo privado" de "grupo inexistente" para quem não participa. */
export async function lookupGroupSlug(slug: string) {
  const key = `/${slug}`;
  if (groupAccess.has(slug) || pending.has(key) || getDb().groups.some((g) => g.slug === slug)) return;
  if (!getDb().session.userId) return;
  pending.add(key);
  const { data } = await supabase().rpc("group_access", { p_slug: slug });
  groupAccess.set(slug, (data as "member" | "private" | "missing") ?? "missing");
  pending.delete(key);
  replaceDb(extrasInto(getDb()));
}

// ---------- Colunas e montagem (leitura completa e parcial) ----------

const PROFILE_COLS = "id, handle, display_name, avatar_color, avatar_url, removed_at";
const DETAILS_COLS = "user_id, member_since, cover, accent, track_name, track_artist, track_image_url";
const PRIVACY_COLS = "user_id, show_top_in_preview, friend_requests, in_suggestions, group_invites";
const FRIENDSHIP_COLS = "id, requester_id, addressee_id, status, created_at, accepted_at";
const GROUP_COLS = "id, slug, name, tagline, chart_size, start_date, policy, status, started_at, entries_open, created_at";
const MEMBER_COLS = "group_id, user_id, role, joined_at, counts_from_week, left_at";
const INVITE_COLS = "group_id, code";
const readMembers = (sb: SupabaseClient) => selectAll<MemberRow>(sb, "group_members", MEMBER_COLS, (q) => q.order("joined_at"));

function groupsOf(groups: GroupRow[], members: MemberRow[], invites: InviteRow[]): Group[] {
  const inviteBy = new Map(invites.map((i) => [i.group_id, i.code]));
  return groups.map((g) => ({
    id: g.id,
    name: g.name,
    tagline: g.tagline ?? undefined,
    slug: g.slug,
    createdAt: g.created_at,
    startDate: g.start_date,
    chartSize: g.chart_size,
    policy: g.policy,
    status: g.status,
    startedAt: g.started_at ?? undefined,
    entriesOpen: g.entries_open,
    inviteCode: inviteBy.get(g.id) ?? "",
    memberships: members
      .filter((m) => m.group_id === g.id)
      .map((m) => ({
        userId: m.user_id,
        role: m.role,
        joinedAt: m.joined_at,
        ...(m.counts_from_week ? { countsFromWeekId: weekIdOf(m.counts_from_week) } : {}),
        ...(m.left_at ? { leftAt: m.left_at } : {}),
      })),
  }));
}

function friendshipsOf(rows: FriendshipRow[]): Friendship[] {
  return rows.map((f) => ({
    id: f.id,
    requesterId: f.requester_id,
    addresseeId: f.addressee_id,
    status: f.status,
    createdAt: f.created_at,
    ...(f.accepted_at ? { acceptedAt: f.accepted_at } : {}),
  }));
}

// ---------- Leitura completa ----------

async function readAll(): Promise<AppDb> {
  const sb = supabase();
  const { data: { session } } = await sb.auth.getSession();
  const empty: AppDb = {
    groups: [], users: [], friendships: [], blocks: { blocked: [], blockedBy: [] }, session: { userId: null, primaryGroupByUser: {} },
    catalog: { items: [], weeks: [], rankings: [], rankingIndex: [], syncFailures: [], storedCharts: [], closingWeeks: [] },
  };
  knownUser = session?.user.id ?? null;
  if (!session) return empty;
  const me = session.user.id;
  mark("leitura-inicio");

  // Bloqueios (regras › Social da Fase 3): quem eu bloqueei vem com nome, mesmo sem grupo em comum.
  // O pedido do Supabase só sai quando alguém espera a resposta: o .then o faz sair já, na primeira onda.
  const blocksRead = sb.rpc("my_blocks").then((r) => r);
  // Privacidade: a própria e a de quem a pessoa vê por inteiro (sugestões e botões dependem dela).
  // Se a leitura falhar, vale o padrão de todos (a tela não trava por causa disso; o banco confere as regras de qualquer jeito).
  const privacyRead = selectAll<PrivacyRow>(sb, "privacy_settings", PRIVACY_COLS).catch(
    (e: unknown) => {
      console.warn("privacy_settings indisponível; usando o padrão", e);
      return [] as PrivacyRow[];
    },
  );
  const [profiles, details, lastfm, sync, syncErrors, friendships, prefs, groups, members, invites, weeks, rankings, chartHeads, chartEntries, chartListeners, weekMembers] =
    await Promise.all([
      selectAll<ProfileRow>(sb, "profiles", PROFILE_COLS),
      selectAll<DetailsRow>(sb, "profile_details", DETAILS_COLS),
      selectAll<LastfmRow>(sb, "lastfm_connections", "user_id, username, connected_at"),
      selectAll<SyncRow>(sb, "sync_state", "user_id, status, failure_kind, last_success_at, last_attempt_at, next_retry_at, progress_done, progress_total"),
      selectAll<SyncErrorRow>(sb, "sync_error_details", "user_id, message"),
      selectAll<FriendshipRow>(sb, "friendships", FRIENDSHIP_COLS),
      selectAll<PrefsRow>(sb, "user_preferences", "user_id, primary_group_id"),
      selectAll<GroupRow>(sb, "groups", GROUP_COLS),
      readMembers(sb),
      selectAll<InviteRow>(sb, "group_invites", INVITE_COLS),
      selectAll<WeekRow>(sb, "weeks", "id, status", (q) => q.in("status", ["closed", "closing"]).order("id")),
      // Índice leve (3 linhas por pessoa e semana): quem tem dados em que semana.
      // Ordem fixa pela chave: sem ela, a paginação pode repetir ou pular linhas.
      selectAll<RankingRow>(sb, "user_weekly_rankings", "user_id, week_id, category, status, failure_kind", (q) =>
        q.order("user_id").order("week_id").order("category"),
      ),
      // Charts gravados e congelados pelo servidor (só os dos grupos de que a pessoa participa).
      selectAll<ChartHeadRow>(sb, "group_week_charts", "group_id, week_id, category, status, stats"),
      selectAll<ChartEntryRow>(sb, "group_chart_entries", "group_id, week_id, category, item_id, position, points, plays, movement, delta, peak, weeks_on_chart", (q) =>
        q.order("group_id").order("week_id").order("category").order("item_id"),
      ),
      selectAll<ChartListenerRow>(sb, "group_chart_listeners", "group_id, week_id, category, item_id, user_id, plays", (q) =>
        q.order("group_id").order("week_id").order("category").order("item_id").order("user_id"),
      ),
      selectAll<WeekMemberRow>(sb, "group_week_members", "group_id, week_id, user_id, had_data"),
    ]);

  // As posições (o que pesa) só das semanas que as telas usam (ver rankingSlices).
  const closedDates = weeks.filter((w) => w.status === "closed").map((w) => w.id);
  // Semanas com dados (em qualquer categoria) de cada pessoa, em ordem.
  const weekSets = new Map<string, Set<string>>();
  for (const r of rankings) {
    if (r.status !== "ok") continue;
    const set = weekSets.get(r.user_id) ?? new Set<string>();
    set.add(r.week_id);
    weekSets.set(r.user_id, set);
  }
  const weeksWithData = new Map([...weekSets].map(([u, set]) => [u, [...set].sort()]));
  mark("tabelas-prontas");
  const entries = await loadEntries(sb, rankingSlices({ me, rankings, groups, members, closedDates, chartHeads }), weeksWithData);

  // Só os itens que aparecem nos rankings carregados e nos charts gravados.
  const itemIds = [...new Set([...entries.map((e) => e.item_id), ...chartEntries.map((e) => e.item_id)])];
  const items = await fetchItems(sb, itemIds);
  mark("itens-prontos");

  const byUser = <T extends { user_id: string }>(rows: T[]) => new Map(rows.map((r) => [r.user_id, r]));
  const detailsBy = byUser(details);
  const lastfmBy = byUser(lastfm);
  const syncBy = byUser(sync);
  const errorBy = byUser(syncErrors);
  const privacyBy = byUser(await privacyRead);

  const users: User[] = profiles.map((p) =>
    userOf(p, {
      memberSince: detailsBy.get(p.id)?.member_since,
      ...(detailsBy.has(p.id) ? { look: lookOf(detailsBy.get(p.id)!) } : {}),
      ...(privacyBy.has(p.id) ? { privacy: privacyOf(privacyBy.get(p.id)!) } : {}),
      email: p.id === me ? session.user.email : undefined,
      lastfm: lastfmOf(lastfmBy.get(p.id), syncBy.get(p.id), errorBy.get(p.id)?.message),
    }),
  );

  const { data: blocksData, error: blocksError } = await blocksRead;
  if (blocksError) throw blocksError;
  const blocksRaw = (blocksData ?? { blocked: [], blockedBy: [] }) as {
    blocked: { id: string; handle: string | null; displayName: string; avatarColor: string; avatarUrl: string | null; since: string }[];
    blockedBy: string[];
  };
  const blocks: Blocks = {
    blocked: blocksRaw.blocked.map((b) => ({
      user: userOf({ id: b.id, handle: b.handle, display_name: b.displayName, avatar_color: b.avatarColor, avatar_url: b.avatarUrl, removed_at: null }),
      since: b.since,
    })),
    blockedBy: blocksRaw.blockedBy,
  };

  const groupsOut = groupsOf(groups, members, invites);
  const friendshipsOut = friendshipsOf(friendships);

  const rankingKey = (u: string, w: string, c: string) => `${u}|${w}|${c}`;
  const loaded = new Set(entries.map((e) => `${e.user_id}|${e.week_id}`));
  const rankingsOut = new Map<string, UserWeeklyRanking>();
  const syncFailures: SyncFailure[] = [];
  const rankingIndex: RankingIndexEntry[] = [];
  for (const r of rankings) {
    if (r.status === "failed") syncFailures.push({ userId: r.user_id, weekId: weekIdOf(r.week_id), failure: r.failure_kind ?? "temporary" });
    if (r.category === "artist") rankingIndex.push({ userId: r.user_id, weekId: weekIdOf(r.week_id), hasData: r.status === "ok" });
    // Ranking vazio já é conhecido; com dados, só entra se as posições foram carregadas.
    if (r.status === "empty" || (r.status === "ok" && loaded.has(`${r.user_id}|${r.week_id}`))) {
      rankingsOut.set(rankingKey(r.user_id, r.week_id, r.category), { userId: r.user_id, weekId: weekIdOf(r.week_id), category: r.category, entries: [] });
    }
  }
  for (const e of entries) {
    rankingsOut.get(rankingKey(e.user_id, e.week_id, e.category))?.entries.push({ itemId: e.item_id, position: e.position, plays: e.plays });
  }
  for (const r of rankingsOut.values()) r.entries.sort((a, b) => a.position - b.position || b.plays - a.plays);

  const primary = prefs.find((p) => p.user_id === me)?.primary_group_id;
  const itemsOut: MusicItem[] = items.map(itemOf);

  return {
    users,
    groups: groupsOut,
    friendships: friendshipsOut,
    blocks,
    session: { userId: me, primaryGroupByUser: primary ? { [me]: primary } : {} },
    catalog: {
      items: itemsOut,
      weeks: weeks.filter((w) => w.status === "closed").map((w) => weekFromDate(w.id)),
      rankings: [...rankingsOut.values()],
      rankingIndex,
      syncFailures,
      storedCharts: storedChartsOf(chartHeads, chartEntries, chartListeners, weekMembers),
      closingWeeks: weeks.filter((w) => w.status === "closing").map((w) => weekFromDate(w.id)),
    },
  };
}

// ---------- Rankings sob demanda ----------

const weekLoads = new Map<string, Promise<void>>();
/** Pessoa e semana cujas posições vieram do cache do aparelho e ainda não foram relidas nesta visita. */
const staleKeys = new Set<string>();
/** Última vez que os rankings do cache do aparelho foram dados como vencidos (relidos quando a tela usa). */
let checkedAt = Date.now();
/** Intervalo entre conferências dos rankings do cache (pedido em 12/12/2026: no máximo uma vez por dia). */
const CHECK_EVERY = 24 * 60 * 60 * 1000;
/**
 * Pessoa e semana com as posições na memória. Conta quem tem alguma posição: a leitura completa
 * também traz os rankings vazios (uma categoria sem dados), que sozinhos não carregam a semana.
 */
const loadedKeys = (rankings: UserWeeklyRanking[]) => new Set(rankings.filter((r) => r.entries.length > 0).map((r) => `${r.userId}|${r.weekId}`));

/**
 * Carrega as posições de algumas pessoas em algumas semanas (Maiores ouvintes,
 * Match, Comparar, Conquistas): a leitura inicial só traz a última semana dos
 * outros. As regras de acesso já deixam ler quem divide um grupo ativo.
 * Tudo o que falta vai junto: posições em blocos de 12 semanas por pessoa e os
 * itens num pedido só (antes: 2 pedidos por semana). Cada pessoa e semana é lida
 * uma vez; erro libera para tentar de novo.
 */
export function ensureRankings(pairs: Pair[], { force = false }: { force?: boolean } = {}): Promise<void> {
  const { rankings } = getDb().catalog;
  // force: relê mesmo o que já está na memória (o que veio do cache do aparelho).
  const have = force ? new Set<string>() : loadedKeys(rankings);
  const seen = new Set<string>();
  const missing = pairs.filter((p) => {
    const k = `${p.userId}|${p.weekId}`;
    if (seen.has(k) || weekLoads.has(k) || have.has(k)) return false;
    seen.add(k);
    return true;
  });
  const waiting = pairs.map((p) => weekLoads.get(`${p.userId}|${p.weekId}`)).filter(Boolean);
  if (missing.length === 0) return Promise.all(waiting).then(() => undefined);
  const slices: Slices = new Map();
  for (const p of missing) {
    const set = slices.get(p.userId);
    const dates = set === "all" || !set ? new Set<string>() : set;
    dates.add(p.weekId.replace(/^w-/, ""));
    slices.set(p.userId, dates);
  }
  const load = (async () => {
    const sb = supabase();
    const entries = await loadEntries(sb, slices, new Map());
    const known = new Set(getDb().catalog.items.map((i) => i.id));
    const need = [...new Set(entries.map((e) => e.item_id))].filter((id) => !known.has(id));
    const newItems: MusicItem[] = (await fetchItems(sb, need)).map(itemOf);
    const added = new Map<string, UserWeeklyRanking>();
    for (const e of entries) {
      const k = `${e.user_id}|${e.week_id}|${e.category}`;
      let r = added.get(k);
      if (!r) added.set(k, (r = { userId: e.user_id, weekId: weekIdOf(e.week_id), category: e.category, entries: [] }));
      r.entries.push({ itemId: e.item_id, position: e.position, plays: e.plays });
    }
    for (const r of added.values()) r.entries.sort((a, b) => a.position - b.position || b.plays - a.plays);
    const replaced = new Set(missing.map((p) => `${p.userId}|${p.weekId}`));
    for (const k of replaced) staleKeys.delete(k);
    const cur = getDb();
    const curIds = new Set(cur.catalog.items.map((i) => i.id));
    replaceDb({
      ...cur,
      catalog: {
        ...cur.catalog,
        items: [...cur.catalog.items, ...newItems.filter((i) => !curIds.has(i.id))],
        rankings: [
          ...cur.catalog.rankings.filter(
            (r) => !added.has(`${r.userId}|${r.weekId}|${r.category}`) && !(r.entries.length > 0 && replaced.has(`${r.userId}|${r.weekId}`)),
          ),
          ...added.values(),
        ],
      },
    });
  })();
  for (const p of missing) weekLoads.set(`${p.userId}|${p.weekId}`, load);
  load.catch(() => {
    for (const p of missing) weekLoads.delete(`${p.userId}|${p.weekId}`);
  });
  return Promise.all([load, ...waiting]).then(() => undefined);
}

/** O que falta ler destes pares (ver splitPairs): "missing" a tela espera; "stale" atualiza por trás. */
export function rankingNeeds(pairs: Pair[]): { missing: Pair[]; stale: Pair[] } {
  const { rankingIndex, rankings } = getDb().catalog;
  const withData = new Set(rankingIndex.filter((r) => r.hasData).map((r) => `${r.userId}|${r.weekId}`));
  const loaded = loadedKeys(rankings);
  return splitPairs(pairs, withData, loaded, staleKeys);
}

/** Lê o que falta (a promessa espera só isso) e, por trás, relê o que veio do cache do aparelho. */
export function ensureFresh(pairs: Pair[]): Promise<void> {
  const { missing, stale } = rankingNeeds(pairs);
  if (stale.length) ensureRankings(stale, { force: true }).catch((e) => console.warn("Não deu para atualizar os rankings do cache", e));
  return ensureRankings(missing);
}

/** Todas as semanas com dados de uma pessoa (chart pessoal, Chart Run, Almanaque do perfil). */
export function userHistoryPairs(userId: string): Pair[] {
  return getDb().catalog.rankingIndex.filter((r) => r.userId === userId && r.hasData).map((r) => ({ userId, weekId: r.weekId }));
}

/** O que o chart de um grupo em rascunho usa (calculado na hora; fora da leitura inicial). */
export function groupChartPairs(group: Group): Pair[] {
  return draftChartPairs(group, getDb().catalog.weeks);
}

/**
 * Histórico inteiro de uma pessoa (chart pessoal, Chart Run, Almanaque do perfil):
 * fora da leitura inicial desde a etapa 4 do plano do tempo de carregamento.
 */
export function ensureUserHistory(userId: string): Promise<void> {
  return ensureFresh(userHistoryPairs(userId));
}

// ---------- Atualização ----------

let inFlight: Promise<void> | null = null;
/** Quem estava logado na última leitura (undefined: a primeira ainda não leu a sessão). */
let knownUser: string | null | undefined;
let again = false;

/** Relê o banco. Chamadas seguidas viram uma leitura a mais, não várias. */
export function refreshRemote(): Promise<void> {
  if (inFlight) {
    again = true;
    return inFlight;
  }
  inFlight = (async () => {
    do {
      again = false;
      try {
        const next = await readAll();
        mark("leitura-fim");
        // Quem entrou ou saiu da sessão: as prévias e acessos antigos não valem mais.
        if (next.session.userId !== getDb().session.userId) groupAccess.clear();
        weekLoads.clear();
        if (!next.session.userId) {
          staleKeys.clear();
          void clearCachedDb();
        }
        replaceDb(extrasInto(keepLoaded(next, getDb())));
      } catch (e) {
        console.error("Falha ao ler o Supabase", e);
        // Mesmo com erro, sai do "carregando" para a tela poder mostrar o estado.
        replaceDb(extrasInto(getDb()));
      }
    } while (again);
    inFlight = null;
  })();
  return inFlight;
}

/**
 * A leitura completa não traz as posições lidas sob demanda (histórico do perfil, rascunhos,
 * Conquistas) nem as do cache do aparelho. Elas continuam valendo se a semana ainda tem dados
 * no índice novo (a pessoa ainda pode ver); as relidas agora deixam de ser "do cache".
 */
function keepLoaded(next: AppDb, prev: AppDb): AppDb {
  const fresh = loadedKeys(next.catalog.rankings);
  for (const k of fresh) staleKeys.delete(k);
  if (!next.session.userId || prev.session.userId !== next.session.userId) {
    staleKeys.clear();
    return next;
  }
  const withData = new Set(next.catalog.rankingIndex.filter((r) => r.hasData).map((r) => `${r.userId}|${r.weekId}`));
  const kept = prev.catalog.rankings.filter((r) => {
    const k = `${r.userId}|${r.weekId}`;
    return r.entries.length > 0 && !fresh.has(k) && withData.has(k);
  });
  if (kept.length === 0) return next;
  const itemIds = new Set(next.catalog.items.map((i) => i.id));
  const needed = new Set(kept.flatMap((r) => r.entries.map((e) => e.itemId)));
  const items = prev.catalog.items.filter((i) => needed.has(i.id) && !itemIds.has(i.id));
  return { ...next, catalog: { ...next.catalog, rankings: [...next.catalog.rankings, ...kept], items: [...next.catalog.items, ...items] } };
}

export type RefreshPart = "profiles" | "privacy" | "groups" | "friendships";

/**
 * Releitura parcial depois de uma ação (plano do tempo de carregamento, etapa 3):
 * só as tabelas que a ação muda, sem rankings nem charts. Ações que mudam o que a
 * pessoa pode ver (entrar ou sair de grupo, amizade aceita ou desfeita, bloqueio,
 * Last.fm desligado) continuam com refreshRemote(). Com uma leitura completa em
 * andamento, pede mais uma completa (ela pode ter começado antes da ação).
 * Erro na parcial cai na completa.
 */
export async function refreshParts(parts: RefreshPart[]): Promise<void> {
  if (inFlight || getDbVersion() < 0) return refreshRemote();
  const sb = supabase();
  const want = new Set(parts);
  try {
    const [profiles, details, privacy, groups, members, invites, friendships, session] = await Promise.all([
      want.has("profiles") ? selectAll<ProfileRow>(sb, "profiles", PROFILE_COLS) : null,
      want.has("profiles") ? selectAll<DetailsRow>(sb, "profile_details", DETAILS_COLS) : null,
      want.has("privacy") ? selectAll<PrivacyRow>(sb, "privacy_settings", PRIVACY_COLS) : null,
      want.has("groups") ? selectAll<GroupRow>(sb, "groups", GROUP_COLS) : null,
      want.has("groups") ? readMembers(sb) : null,
      want.has("groups") ? selectAll<InviteRow>(sb, "group_invites", INVITE_COLS) : null,
      want.has("friendships") ? selectAll<FriendshipRow>(sb, "friendships", FRIENDSHIP_COLS) : null,
      want.has("profiles") ? sb.auth.getSession().then((r) => r.data.session) : null,
    ]);
    // Uma leitura completa que começou durante a parcial vale mais (é mais nova e inteira).
    if (inFlight) return inFlight;
    const db = getDb();
    let users = db.users;
    if (profiles && details) {
      const profileBy = new Map(profiles.map((r) => [r.id, r]));
      const detailsBy = new Map(details.map((r) => [r.user_id, r]));
      users = users.map((u) => {
        const p = profileBy.get(u.id);
        if (!p) return u;
        const d = detailsBy.get(u.id);
        const fresh = userOf(p);
        return {
          ...u,
          displayName: fresh.displayName,
          handle: fresh.handle,
          avatarColor: fresh.avatarColor,
          avatarUrl: fresh.avatarUrl,
          ...(d ? { memberSince: d.member_since, look: lookOf(d) } : {}),
          ...(u.id === db.session.userId && session ? { email: session.user.email } : {}),
        };
      });
    }
    if (privacy) {
      const privacyBy = new Map(privacy.map((r) => [r.user_id, r]));
      users = users.map((u) => (privacyBy.has(u.id) ? { ...u, privacy: privacyOf(privacyBy.get(u.id)!) } : u));
    }
    replaceDb(
      extrasInto({
        ...db,
        users,
        ...(groups && members && invites ? { groups: groupsOf(groups, members, invites) } : {}),
        ...(friendships ? { friendships: friendshipsOf(friendships) } : {}),
      }),
    );
  } catch (e) {
    console.warn("Releitura parcial falhou; relendo tudo", e);
    await refreshRemote();
  }
}

/**
 * Leitura leve, só do estado da sincronização (para a tela acompanhar o
 * progresso sem reler todos os rankings). Quando alguém termina de
 * sincronizar, relê tudo (chegaram rankings novos).
 */
export async function refreshSyncStatus(): Promise<void> {
  if (inFlight) return;
  const sb = supabase();
  try {
    const [lastfm, sync, syncErrors] = await Promise.all([
      selectAll<LastfmRow>(sb, "lastfm_connections", "user_id, username, connected_at"),
      selectAll<SyncRow>(sb, "sync_state", "user_id, status, failure_kind, last_success_at, last_attempt_at, next_retry_at, progress_done, progress_total"),
      selectAll<SyncErrorRow>(sb, "sync_error_details", "user_id, message"),
    ]);
    const lastfmBy = new Map(lastfm.map((r) => [r.user_id, r]));
    const syncBy = new Map(sync.map((r) => [r.user_id, r]));
    const errorBy = new Map(syncErrors.map((r) => [r.user_id, r]));
    const db = getDb();
    let finished = false;
    const users = db.users.map((u) => {
      if (!lastfmBy.has(u.id)) return u;
      const next = lastfmOf(lastfmBy.get(u.id), syncBy.get(u.id), errorBy.get(u.id)?.message);
      if (u.lastfm.status !== "connected" && next.status === "connected") finished = true;
      return { ...u, lastfm: next };
    });
    if (finished) await refreshRemote();
    else replaceDb({ ...db, users });
  } catch (e) {
    console.error("Falha ao ler o estado da sincronização", e);
  }
}

let started = false;

/** Primeira leitura e acompanhamento da sessão (login, saída, troca de e-mail). */
export function startRemoteSync() {
  if (started || typeof window === "undefined") return;
  started = true;
  void restoreThenRefresh();
  // Cada leitura nova vai para o cache do aparelho (agrupada; sem sessão, não guarda).
  subscribeDb(() => saveCachedDbSoon(getDb(), () => ({ checkedAt, stale: [...staleKeys] })));
  supabase().auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") {
      staleKeys.clear();
      void clearCachedDb();
    }
    // O Supabase também avisa SIGNED_IN ao restaurar a sessão (carga da página, foco na aba):
    // só relê se a pessoa mudou, ou se a primeira leitura ainda não tinha a sessão.
    const sameUser = (session?.user.id ?? null) === knownUser || (knownUser === undefined && inFlight !== null);
    if ((event === "SIGNED_IN" && !sameUser) || event === "SIGNED_OUT" || event === "USER_UPDATED") {
      // Fora do callback: o cliente do Supabase não deve ser chamado dentro dele.
      setTimeout(() => void refreshRemote(), 0);
    }
  });
}

/**
 * Abre na hora com a última leitura guardada no aparelho (da mesma pessoa) e relê por trás.
 * As posições do cache são relidas quando a tela usar, no máximo uma vez por dia.
 */
async function restoreThenRefresh() {
  const reading = refreshRemote();
  try {
    const { data: { session } } = await supabase().auth.getSession();
    if (!session) return;
    const cached = await loadCachedDb(session.user.id);
    // A leitura nova pode ter chegado antes: ela vale mais.
    if (!cached || getDbVersion() >= 0) return;
    // O que ficou por reler da última vez continua na fila; passado um dia, tudo volta para a fila.
    for (const k of cached.stale) staleKeys.add(k);
    checkedAt = cached.checkedAt;
    if (Date.now() - checkedAt >= CHECK_EVERY) {
      for (const k of loadedKeys(cached.db.catalog.rankings)) staleKeys.add(k);
      checkedAt = Date.now();
    }
    mark("cache-pronto");
    replaceDb(cached.db);
  } catch (e) {
    console.warn("Não deu para abrir o cache do aparelho", e);
  }
  await reading;
}
