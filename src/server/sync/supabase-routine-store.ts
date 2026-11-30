import "server-only";
/** RoutineStore com o Supabase (chave de serviço). */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ItemNames } from "@/domain/item-identity";
import type { Category, Group, GroupWeekChart, MusicItem } from "@/domain/types";
import type { RankingState } from "@/domain/week-closing";
import type { RoutineStore, StoredRanking } from "./routine";

const PAGE = 1000;

async function all<T>(query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await query(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}

function must<T>(r: { data: T; error: { message: string } | null }, what: string): T {
  if (r.error) throw new Error(`${what}: ${r.error.message}`);
  return r.data;
}

export class SupabaseRoutineStore implements RoutineStore {
  constructor(private readonly db: SupabaseClient) {}

  async openWeek(friday: string) {
    return must(await this.db.rpc("open_week", { p_week: friday }), "open_week") as number;
  }

  async weeks() {
    const rows = await all<{ id: string; status: "open" | "closing" | "closed" }>((a, b) =>
      this.db.from("weeks").select("id, status").in("status", ["closing", "closed"]).order("id").range(a, b),
    );
    return new Map(rows.map((r) => [r.id, r.status as "closing" | "closed"]));
  }

  async connectedUserIds() {
    const rows = await all<{ user_id: string }>((a, b) => this.db.from("lastfm_connections").select("user_id").eq("sync_enabled", true).order("user_id").range(a, b));
    return new Set(rows.map((r) => r.user_id));
  }

  async rankingStates(friday: string) {
    const rows = await all<{ user_id: string; status: RankingState }>((a, b) =>
      this.db.from("user_weekly_rankings").select("user_id, status").eq("week_id", friday).eq("category", "artist").order("user_id").range(a, b),
    );
    return new Map(rows.map((r) => [r.user_id, r.status]));
  }

  async markUnavailable(userId: string, friday: string) {
    must(await this.db.rpc("mark_week_unavailable", { p_user: userId, p_week: friday }), "mark_week_unavailable");
  }

  async startedGroups(): Promise<Group[]> {
    const groups = await all<{ id: string; slug: string; name: string; chart_size: 10 | 15 | 25; start_date: string; started_at: string; created_at: string }>(
      (a, b) => this.db.from("groups").select("id, slug, name, chart_size, start_date, started_at, created_at").eq("status", "started").order("id").range(a, b),
    );
    if (!groups.length) return [];
    const members = await all<{ group_id: string; user_id: string; role: "admin" | "member"; joined_at: string; counts_from_week: string | null; left_at: string | null }>(
      (a, b) =>
        this.db
          .from("group_members")
          .select("group_id, user_id, role, joined_at, counts_from_week, left_at")
          .in("group_id", groups.map((g) => g.id))
          .order("id")
          .range(a, b),
    );
    return groups.map((g) => ({
      id: g.id,
      name: g.name,
      slug: g.slug,
      createdAt: g.created_at,
      startDate: g.start_date,
      chartSize: g.chart_size,
      policy: "next-full-week",
      status: "started",
      startedAt: g.started_at,
      entriesOpen: false,
      inviteCode: "",
      memberships: members
        .filter((m) => m.group_id === g.id)
        .map((m) => ({
          userId: m.user_id,
          role: m.role,
          joinedAt: m.joined_at,
          ...(m.counts_from_week ? { countsFromWeekId: `w-${m.counts_from_week}` } : {}),
          ...(m.left_at ? { leftAt: m.left_at } : {}),
        })),
    }));
  }

  async storedCharts(groupId: string) {
    const rows = await all<{ week_id: string; category: Category }>((a, b) =>
      this.db.from("group_week_charts").select("week_id, category").eq("group_id", groupId).order("week_id").range(a, b),
    );
    return new Set(rows.map((r) => `${r.week_id}|${r.category}`));
  }

  async rankingsOf(userIds: string[]): Promise<StoredRanking[]> {
    if (!userIds.length) return [];
    const heads = await all<{ user_id: string; week_id: string; category: Category; status: RankingState }>((a, b) =>
      this.db.from("user_weekly_rankings").select("user_id, week_id, category, status").in("user_id", userIds).order("week_id").range(a, b),
    );
    const entries = await all<{ user_id: string; week_id: string; category: Category; item_id: string; position: number; plays: number }>((a, b) =>
      this.db
        .from("user_ranking_entries")
        .select("user_id, week_id, category, item_id, position, plays")
        .in("user_id", userIds)
        .order("week_id")
        .order("position")
        .range(a, b),
    );
    const out = new Map<string, StoredRanking>();
    for (const h of heads) out.set(`${h.user_id}|${h.week_id}|${h.category}`, { userId: h.user_id, week: h.week_id, category: h.category, state: h.status, entries: [] });
    for (const e of entries) out.get(`${e.user_id}|${e.week_id}|${e.category}`)?.entries.push({ itemId: e.item_id, position: e.position, plays: e.plays });
    return [...out.values()];
  }

  async itemNames(): Promise<ItemNames> {
    const rows = await all<{ id: string; category: Category; name: string; artist_name: string | null }>((a, b) =>
      this.db.from("items").select("id, category, name, artist_name").order("id").range(a, b),
    );
    const map = new Map<string, Pick<MusicItem, "name" | "artistName">>(rows.map((r) => [r.id, { name: r.name, ...(r.artist_name ? { artistName: r.artist_name } : {}) }]));
    return (id) => map.get(id);
  }

  async saveChart(chart: GroupWeekChart, friday: string, members: { userId: string; hadData: boolean }[]) {
    must(
      await this.db.rpc("save_group_week_chart", {
        p_group: chart.groupId,
        p_week: friday,
        p_category: chart.category,
        p_entries: chart.entries.map((e) => ({
          itemId: e.itemId,
          position: e.position,
          points: e.points,
          plays: e.plays,
          movement: e.movement,
          delta: e.delta ?? null,
          peak: e.peak,
          weeksOnChart: e.weeksOnChart,
          listeners: e.listeners,
        })),
        p_members: members,
        p_stats: chart.stats,
        p_frozen: true,
      }),
      "save_group_week_chart",
    );
  }

  async closeWeek(friday: string) {
    must(await this.db.rpc("close_week", { p_week: friday }), "close_week");
  }

  async purgeNotifications() {
    const r = await this.db.rpc("purge_old_notifications");
    must(r, "purge_old_notifications");
    return (r.data as number | null) ?? 0;
  }
}
