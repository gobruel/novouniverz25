/**
 * Ações do Feed e da interação nos itens (Fase 3, lote B), pelas funções do
 * banco. Depois de cada uma, relê o que a tela mostra.
 */
import type { ReportReason } from "@/data/report-reasons";
import type { AlmanacRecordId } from "@/domain/almanac";
import { REACTIONS } from "@/data/reactions";
import {
  activityKey,
  countsKey,
  feedKey,
  interactionKey,
  patch,
  reload,
  weekDate,

  type FeedPage,
  type ItemInteractionData,
} from "@/data/feed";
import { toggleReaction } from "@/domain/feed-rules";
import type { Category } from "@/domain/types";
import { dbErrorCode, supabase } from "@/lib/supabase";

export type FeedError = "empty" | "too-long" | "not-member" | "not-allowed" | "invalid-spotify" | "invalid-attachment" | "network";
export type FeedResult = { ok: true } | { ok: false; error: FeedError };

const KNOWN: FeedError[] = ["empty", "too-long", "not-member", "not-allowed", "invalid-spotify", "invalid-attachment"];
const ORDER = REACTIONS.map((r) => r.emoji);

async function run(fn: string, args: Record<string, unknown>): Promise<{ ok: true; data: unknown } | { ok: false; error: FeedError }> {
  const { data, error } = await supabase().rpc(fn, args);
  if (!error) return { ok: true, data };
  const code = dbErrorCode(error) as FeedError | null;
  return { ok: false, error: code && KNOWN.includes(code) ? code : "network" };
}

/** O item de um chart: grupo, semana ("w-AAAA-MM-DD"), categoria e item. */
export interface ItemRef {
  groupId: string;
  weekId: string;
  category: Category;
  itemId: string;
  /** Chart especial: id do período ("mensal-2026-11"); weekId é a última semana dele. */
  period?: string;
}

const itemArgs = (r: ItemRef) => ({ p_group: r.groupId, p_week: weekDate(r.weekId), p_category: r.category, p_item: r.itemId, p_period: r.period ?? "" });

async function afterItem(r: ItemRef) {
  await Promise.all([reload(interactionKey(r.groupId, r.weekId, r.category, r.itemId, r.period)), reload(countsKey(r.groupId, r.weekId, r.category, r.period))]);
}

export type NewAttachment =
  | null
  | { kind: "item"; weekId: string; category: Category; itemId: string }
  | { kind: "almanac"; record: AlmanacRecordId; category: Category; itemId: string }
  | { kind: "spotify"; url: string };

export const feedService = {
  // ---------- Item do chart ----------

  async comment(r: ItemRef, body: string): Promise<FeedResult> {
    const res = await run("add_item_comment", { ...itemArgs(r), p_body: body });
    await afterItem(r);
    void reload(activityKey(r.groupId));
    return res.ok ? { ok: true } : res;
  },

  async editComment(r: ItemRef, id: string, body: string): Promise<FeedResult> {
    const res = await run("edit_item_comment", { p_id: id, p_body: body });
    await afterItem(r);
    return res.ok ? { ok: true } : res;
  },

  async deleteComment(r: ItemRef, id: string): Promise<FeedResult> {
    const res = await run("delete_item_comment", { p_id: id });
    await afterItem(r);
    void reload(activityKey(r.groupId));
    return res.ok ? { ok: true } : res;
  },

  /** A reação muda na tela na hora; se o banco recusar, a releitura desfaz. */
  async reactItem(r: ItemRef, emoji: string): Promise<FeedResult> {
    patch<ItemInteractionData>(interactionKey(r.groupId, r.weekId, r.category, r.itemId, r.period), (d) => ({
      ...d,
      reactions: toggleReaction(d.reactions, emoji, ORDER),
    }));
    const res = await run("toggle_item_reaction", { ...itemArgs(r), p_emoji: emoji });
    await afterItem(r);
    return res.ok ? { ok: true } : res;
  },

  // ---------- Posts ----------

  async createPost(groupId: string, body: string, attachment: NewAttachment): Promise<FeedResult> {
    const att =
      attachment?.kind === "item"
        ? { kind: "item", week: weekDate(attachment.weekId), category: attachment.category, itemId: attachment.itemId }
        : attachment;
    const res = await run("create_post", { p_group: groupId, p_body: body, p_attachment: att });
    if (res.ok && attachment?.kind === "spotify") {
      // Título e capa pelo servidor (oEmbed); se falhar, fica só "Ouvir no Spotify".
      const { data } = await supabase().auth.getSession();
      await fetch("/api/feed/spotify", {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}`, "Content-Type": "application/json" },
        body: JSON.stringify({ postId: res.data }),
      }).catch(() => null);
    }
    await reload(feedKey(groupId));
    return res.ok ? { ok: true } : res;
  },

  async editPost(groupId: string, id: string, body: string): Promise<FeedResult> {
    const res = await run("edit_post", { p_id: id, p_body: body });
    await reload(feedKey(groupId));
    return res.ok ? { ok: true } : res;
  },

  async deletePost(groupId: string, id: string): Promise<FeedResult> {
    const res = await run("delete_post", { p_id: id });
    await reload(feedKey(groupId));
    return res.ok ? { ok: true } : res;
  },

  async reactPost(groupId: string, postId: string, emoji: string): Promise<FeedResult> {
    patch<FeedPage>(feedKey(groupId), (d) => ({
      ...d,
      posts: d.posts.map((p) => (p.id === postId ? { ...p, reactions: toggleReaction(p.reactions, emoji, ORDER) } : p)),
    }));
    const res = await run("toggle_post_reaction", { p_post: postId, p_emoji: emoji });
    if (!res.ok) await reload(feedKey(groupId));
    return res.ok ? { ok: true } : res;
  },

  /** Denúncia de comentário ou post: fica gravada para a moderação. */
  async report(kind: "comment" | "post", id: string, reason: ReportReason, details: string) {
    const { error } = await supabase().rpc("report_content", { p_kind: kind, p_id: id, p_reason: reason, p_details: details });
    if (!error) return { ok: true as const };
    const code = /too-many|too-long/.exec(error.message)?.[0] as "too-many" | "too-long" | undefined;
    return { ok: false as const, error: code ?? ("invalid" as const) };
  },
};


