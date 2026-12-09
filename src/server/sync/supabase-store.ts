import "server-only";
/**
 * SyncStore com o Supabase (chave de serviço). Lê e grava só o que a fila
 * precisa: trabalhos, conexão, catálogo de itens e rankings da pessoa.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { SYNC } from "@/domain/constants";
import { nameKey } from "@/domain/item-identity";
import type { Category, ItemAlias, ItemMbidLink, MusicItem, UserRankingEntry } from "@/domain/types";
import { weekFromFriday } from "@/domain/week-calendar";
import type { GenreStore } from "@/server/lastfm/artist-genres";
import type { GenreId } from "@/domain/group-stats";
import type { CatalogSnapshot, JobOutcome, SyncJob, SyncStore } from "./store";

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

export class SupabaseSyncStore implements SyncStore, GenreStore {
  constructor(private readonly db: SupabaseClient) {}

  async claimJob(): Promise<SyncJob | null> {
    const rows = must(await this.db.rpc("claim_sync_job"), "claim_sync_job") as
      | { id: number; user_id: string; kind: "backfill" | "weekly"; week_id: string | null; attempts: number }[]
      | null;
    const j = rows?.[0];
    return j ? { id: j.id, userId: j.user_id, kind: j.kind, weekId: j.week_id, attempts: j.attempts } : null;
  }

  async finishJob(jobId: number, r: JobOutcome) {
    must(
      await this.db.rpc("finish_sync_job", {
        p_job: jobId,
        p_outcome: r.outcome,
        p_code: "code" in r ? r.code : null,
        p_message: "message" in r ? r.message : null,
        p_retry_at: r.outcome === "retry" ? r.retryAt.toISOString() : null,
      }),
      "finish_sync_job",
    );
  }

  async setProgress(userId: string, done: number, total: number) {
    must(
      await this.db.from("sync_state").update({ progress_done: done, progress_total: total, updated_at: new Date().toISOString() }).eq("user_id", userId),
      "progresso",
    );
  }

  async linkOf(userId: string) {
    const conn = must(await this.db.from("lastfm_connections").select("username").eq("user_id", userId).maybeSingle(), "conexão") as {
      username: string;
    } | null;
    if (!conn) return null;
    const sessionKey = must(await this.db.rpc("lastfm_session_key", { p_user: userId }), "sessão") as string | null;
    return { username: conn.username, ...(sessionKey ? { sessionKey } : {}) };
  }

  async savedWeeks(userId: string) {
    const rows = await all<{ week_id: string }>((a, b) =>
      this.db.from("user_weekly_rankings").select("week_id").eq("user_id", userId).eq("category", "artist").range(a, b),
    );
    return new Set(rows.map((r) => r.week_id));
  }

  async userRankings(userId: string) {
    const rows = await all<{ week_id: string; category: Category; item_id: string; position: number; plays: number }>((a, b) =>
      this.db
        .from("user_ranking_entries")
        .select("week_id, category, item_id, position, plays")
        .eq("user_id", userId)
        .order("week_id")
        .order("category")
        .order("position")
        .range(a, b),
    );
    const out = new Map<string, Record<Category, UserRankingEntry[]>>();
    for (const r of rows) {
      let week = out.get(r.week_id);
      if (!week) out.set(r.week_id, (week = { artist: [], track: [], album: [] }));
      week[r.category].push({ itemId: r.item_id, position: r.position, plays: r.plays });
    }
    return out;
  }

  async loadCatalog(): Promise<CatalogSnapshot> {
    const items = await all<{ id: string; category: Category; name: string; artist_name: string | null; image_url: string | null; image_checked_at: string | null }>(
      (a, b) => this.db.from("items").select("id, category, name, artist_name, image_url, image_checked_at").order("id").range(a, b),
    );
    const aliases = await all<{ category: Category; normalized_name: string; normalized_artist: string; item_id: string }>((a, b) =>
      this.db.from("item_aliases").select("category, normalized_name, normalized_artist, item_id").order("item_id").range(a, b),
    );
    const mbids = await all<{ category: Category; mbid: string; item_id: string }>((a, b) =>
      this.db.from("item_mbids").select("category, mbid, item_id").order("mbid").range(a, b),
    );
    return {
      items: items.map(
        (i): MusicItem => ({ id: i.id, category: i.category, name: i.name, ...(i.artist_name ? { artistName: i.artist_name } : {}), imageUrl: i.image_url }),
      ),
      aliases: aliases.map(
        (a): ItemAlias => ({
          category: a.category,
          normalizedName: a.normalized_name,
          ...(a.category === "artist" ? {} : { normalizedArtist: a.normalized_artist }),
          itemId: a.item_id,
        }),
      ),
      mbidLinks: mbids.map((m): ItemMbidLink => ({ category: m.category, mbid: m.mbid, itemId: m.item_id })),
      imageChecked: new Set(items.filter((i) => i.image_checked_at).map((i) => i.id)),
    };
  }

  async saveCatalog(changes: Parameters<SyncStore["saveCatalog"]>[0]) {
    if (changes.newItems.length) {
      must(
        await this.db.from("items").insert(
          changes.newItems.map((i) => ({
            id: i.id,
            category: i.category,
            name: i.name,
            artist_name: i.artistName ?? null,
            normalized_name: nameKey(i.name),
            normalized_artist: i.category === "artist" ? "" : nameKey(i.artistName ?? ""),
            image_url: i.imageUrl ?? null,
            image_checked_at: i.imageCheckedAt?.toISOString() ?? null,
          })),
        ),
        "itens",
      );
    }
    if (changes.newAliases.length) {
      must(
        await this.db.from("item_aliases").upsert(
          changes.newAliases.map((a) => ({
            category: a.category,
            normalized_name: a.normalizedName,
            normalized_artist: a.normalizedArtist ?? "",
            item_id: a.itemId,
            source: "auto",
          })),
          { onConflict: "category,normalized_artist,normalized_name", ignoreDuplicates: true },
        ),
        "aliases",
      );
    }
    if (changes.newMbidLinks.length) {
      must(
        await this.db
          .from("item_mbids")
          .upsert(changes.newMbidLinks.map((m) => ({ category: m.category, mbid: m.mbid, item_id: m.itemId })), {
            onConflict: "category,mbid",
            ignoreDuplicates: true,
          }),
        "MBIDs",
      );
    }
    await this.saveRenames(changes);
    for (const img of changes.newImages) {
      must(
        await this.db.from("items").update({ image_url: img.imageUrl, image_checked_at: new Date().toISOString() }).eq("id", img.itemId).is("image_url", null),
        "imagem",
      );
    }
  }

  async saveRenames(changes: Parameters<SyncStore["saveCatalog"]>[0]) {
    for (const r of changes.renamedItems ?? []) {
      must(await this.db.from("items").update({ name: r.name, ...(r.artistName ? { artist_name: r.artistName } : {}) }).eq("id", r.itemId), "nome");
    }
  }

  /** Mix de gêneros: artistas nunca procurados primeiro, depois os procurados antes de staleBefore. */
  async artistsWithoutGenre(limit: number, staleBefore: Date) {
    return must(
      await this.db
        .from("items")
        .select("id, name")
        .eq("category", "artist")
        .or(`genre_checked_at.is.null,genre_checked_at.lt.${staleBefore.toISOString()}`)
        .order("genre_checked_at", { ascending: true, nullsFirst: true })
        .limit(limit),
      "artistas sem gênero",
    ) as { id: string; name: string }[];
  }

  async saveGenre(itemId: string, genre: GenreId | null, tags: string[]) {
    must(await this.db.rpc("set_artist_genre", { p_item: itemId, p_genre: genre, p_tags: tags.slice(0, 10) }), "gênero");
  }

  async saveImage(itemId: string, imageUrl: string | null) {
    must(
      await this.db
        .from("items")
        .update({ ...(imageUrl ? { image_url: imageUrl } : {}), image_checked_at: new Date().toISOString() })
        .eq("id", itemId),
      "foto",
    );
  }

  async artistsWithoutImage(limit: number, staleBefore?: Date) {
    const q = this.db.from("items").select("id, name").eq("category", "artist");
    return must(
      await (staleBefore
        ? q.or(`and(image_url.is.null,image_checked_at.is.null),image_checked_at.lt.${staleBefore.toISOString()}`).order("image_checked_at", { ascending: true, nullsFirst: true })
        : q.is("image_url", null).is("image_checked_at", null)
      ).limit(limit),
      "artistas sem foto",
    ) as { id: string; name: string }[];
  }

  async saveWeek(userId: string, friday: string, rankings: Record<Category, { itemId: string; position: number; plays: number }[]>) {
    const week = weekFromFriday(friday);
    const start = new Date(week.start);
    // Semana que acabou há menos de 48 h fica "em fechamento" (a rotina fecha); as mais antigas já entram fechadas.
    const end = new Date(start.getTime() + 7 * 86_400_000);
    const closing = Date.now() - end.getTime() < SYNC.unavailableAfterHours * 3_600_000;
    must(
      await this.db.from("weeks").upsert(
        {
          id: friday,
          start_at: start.toISOString(),
          end_at: end.toISOString(),
          status: closing ? "closing" : "closed",
          closed_at: closing ? null : new Date().toISOString(),
        },
        { onConflict: "id", ignoreDuplicates: true },
      ),
      "semana",
    );
    const categories = Object.keys(rankings) as Category[];
    must(
      await this.db.from("user_weekly_rankings").upsert(
        categories.map((category) => ({
          user_id: userId,
          week_id: friday,
          category,
          status: rankings[category].length ? "ok" : "empty",
          failure_kind: null,
          fetched_at: new Date().toISOString(),
        })),
        { onConflict: "user_id,week_id,category" },
      ),
      "rankings",
    );
    must(await this.db.from("user_ranking_entries").delete().eq("user_id", userId).eq("week_id", friday), "limpar posições");
    const entries = categories.flatMap((category) =>
      rankings[category].map((e) => ({ user_id: userId, week_id: friday, category, item_id: e.itemId, position: e.position, plays: e.plays })),
    );
    if (entries.length) must(await this.db.from("user_ranking_entries").insert(entries), "posições");
  }
}
