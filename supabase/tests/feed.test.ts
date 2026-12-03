/**
 * Fase 3, lote B (regras › Social da Fase 3 › Reações e comentários e Feed do grupo):
 * comentários e reações no item (fatia 5), posts (fatia 6) e atividade (fatia 7).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { FEED_LIMITS } from "@/domain/constants";
import { REACTIONS } from "@/data/reactions";
import { createTestDb, type TestDb } from "./banco";

let db: TestDb;
let ana: { id: string }; // administradora
let beto: { id: string }; // membro
let caio: { id: string }; // de fora
let eva: { id: string }; // vai sair do grupo
let grupo: string;
let codigo: string;
let item: string;
const WEEK = "2026-11-20";

type Who = { id: string } | "anon";
async function rpc<T = unknown>(who: Who, fn: string, args: unknown[] = []): Promise<T> {
  const params = args.map((_, i) => `$${i + 1}`).join(", ");
  const rows = await db.as<{ r: T }>(who, `select public.${fn}(${params}) as r`, args);
  return rows[0].r;
}
const handleOf = async (u: { id: string }) => (await db.admin<{ handle: string }>("select handle from public.profiles where id = $1", [u.id]))[0].handle;

interface Interaction {
  reactions: { emoji: string; count: number; mine: boolean }[];
  comments: { id: string; body: string; editedAt: string | null; author: { id: string; removed: boolean } }[];
}
interface Post {
  id: string;
  body: string;
  author: { id: string };
  attachment: { kind: string; url?: string; title?: string | null; item?: { name: string } } | null;
  reactions: { emoji: string; count: number; mine: boolean }[];
}
interface Event {
  kind: string;
  detail: string | null;
  actor: { id: string } | null;
  item: { name: string } | null;
  comment: string | null;
}

const comment = (who: Who, body: string) => rpc<string>(who, "add_item_comment", [grupo, WEEK, "artist", item, body]);
const interaction = (who: Who) => rpc<Interaction>(who, "item_interaction", [grupo, WEEK, "artist", item]);
const feed = (who: Who) => rpc<Post[]>(who, "group_feed", [grupo]);
const activity = (who: Who) => rpc<Event[]>(who, "group_activity", [grupo]);
const notifications = (who: { id: string }) => rpc<{ kind: string; mention: { on: string; itemName?: string } | null }[]>(who, "list_notifications");

beforeEach(async () => {
  db = await createTestDb();
  ana = { id: await db.signUp("ana@univer25.test") };
  beto = { id: await db.signUp("beto@univer25.test") };
  caio = { id: await db.signUp("caio@univer25.test") };
  eva = { id: await db.signUp("eva@univer25.test") };
  grupo = (await rpc<{ id: string }>(ana, "create_group", ["Univerzais", null, "2026-10-16", 10])).id;
  [{ code: codigo }] = await db.admin<{ code: string }>("select code from public.group_invites where group_id = $1", [grupo]);
  await rpc(beto, "join_group", [codigo]);
  await rpc(eva, "join_group", [codigo]);
  [{ id: item }] = await db.admin<{ id: string }>("insert into public.items (category, name, normalized_name) values ('artist', 'IZA', 'iza') returning id");
});

describe("comentários no item", () => {
  it("membros comentam e leem; quem é de fora e visitante não", async () => {
    await comment(beto, "  A MAIOR MERECEU!  ");
    const r = await interaction(ana);
    expect(r.comments.map((c) => [c.body, c.author.id])).toEqual([["A MAIOR MERECEU!", beto.id]]);
    await expect(comment(caio, "oi")).rejects.toThrow("not-member");
    await expect(interaction(caio)).rejects.toThrow("not-member");
    await expect(interaction("anon")).rejects.toThrow(/permission denied/);
    await expect(db.as(beto, "select * from public.item_comments")).rejects.toThrow(/permission denied/);
  });

  it(`texto de 1 a ${FEED_LIMITS.commentMax} caracteres`, async () => {
    await expect(comment(beto, "   ")).rejects.toThrow("empty");
    await expect(comment(beto, "a".repeat(FEED_LIMITS.commentMax + 1))).rejects.toThrow("too-long");
    await comment(beto, "a".repeat(FEED_LIMITS.commentMax));
  });

  it("o autor edita e apaga; o administrador apaga qualquer um; os outros não", async () => {
    const id = await comment(beto, "primeiro");
    await expect(rpc(ana, "edit_item_comment", [id, "mudou"])).rejects.toThrow("not-allowed");
    await expect(rpc(eva, "delete_item_comment", [id])).rejects.toThrow("not-allowed");
    await rpc(beto, "edit_item_comment", [id, "editado"]);
    const [c] = (await interaction(ana)).comments;
    expect(c.body).toBe("editado");
    expect(c.editedAt).not.toBeNull();
    await rpc(ana, "delete_item_comment", [id]);
    expect((await interaction(ana)).comments).toEqual([]);
  });

  it("ex-membro perde o acesso, mas o comentário dele continua", async () => {
    await comment(eva, "tchau");
    await rpc(eva, "leave_group", [grupo]);
    await expect(interaction(eva)).rejects.toThrow("not-member");
    await expect(comment(eva, "voltei?")).rejects.toThrow("not-member");
    expect((await interaction(ana)).comments.map((c) => c.author.id)).toEqual([eva.id]);
  });

  it("bloqueio esconde os comentários entre as duas pessoas", async () => {
    await comment(beto, "do beto");
    await rpc(eva, "block_user", [beto.id]);
    expect((await interaction(eva)).comments).toEqual([]);
    expect((await interaction(ana)).comments).toHaveLength(1);
  });

  it("@menção avisa membros citados (não quem é de fora nem quem escreveu)", async () => {
    await comment(beto, `@${await handleOf(ana)} e @${await handleOf(caio)} e @${await handleOf(beto)}, olha isso`);
    expect(await notifications(ana)).toMatchObject([{ kind: "mention", mention: { on: "comment", itemName: "IZA" } }]);
    expect(await notifications(caio)).toEqual([]);
    expect(await notifications(beto)).toEqual([]);
  });
});

describe("reações", () => {
  it("cada um marca vários emojis, um de cada; clicar de novo tira", async () => {
    expect(await rpc(beto, "toggle_item_reaction", [grupo, WEEK, "artist", item, "🔥"])).toBe(true);
    await rpc(beto, "toggle_item_reaction", [grupo, WEEK, "artist", item, "😂"]);
    await rpc(ana, "toggle_item_reaction", [grupo, WEEK, "artist", item, "🔥"]);
    expect((await interaction(beto)).reactions).toEqual([
      { emoji: "🔥", count: 2, mine: true },
      { emoji: "😂", count: 1, mine: true },
    ]);
    expect(await rpc(beto, "toggle_item_reaction", [grupo, WEEK, "artist", item, "🔥"])).toBe(false);
    expect((await interaction(ana)).reactions).toEqual([
      { emoji: "🔥", count: 1, mine: true },
      { emoji: "😂", count: 1, mine: false },
    ]);
  });

  it("chart especial: reações e comentários do período ficam separados da semana", async () => {
    await rpc(beto, "toggle_item_reaction", [grupo, WEEK, "artist", item, "🔥", "mensal-2026-11"]);
    await rpc(beto, "add_item_comment", [grupo, WEEK, "artist", item, "do mês", "mensal-2026-11"]);
    expect((await interaction(beto)).reactions).toEqual([]);
    const special = await rpc<{ reactions: unknown[]; comments: { body: string }[] }>(beto, "item_interaction", [grupo, WEEK, "artist", item, "mensal-2026-11"]);
    expect(special.reactions).toEqual([{ emoji: "🔥", count: 1, mine: true }]);
    expect(special.comments.map((c) => c.body)).toEqual(["do mês"]);
    expect(await rpc(beto, "week_interaction_counts", [grupo, WEEK, "artist", "mensal-2026-11"])).toEqual({ [item]: { comments: 1, reactions: 1 } });
    await expect(rpc(beto, "toggle_item_reaction", [grupo, WEEK, "artist", item, "🔥", "semestre-x"])).rejects.toThrow();
  });

  it("só os 8 emojis da lista (a mesma do app) e só membros", async () => {
    await expect(rpc(beto, "toggle_item_reaction", [grupo, WEEK, "artist", item, "👍"])).rejects.toThrow("invalid-emoji");
    await expect(rpc(caio, "toggle_item_reaction", [grupo, WEEK, "artist", item, "🔥"])).rejects.toThrow("not-member");
    const [{ r }] = await db.admin<{ r: string[] }>("select private.reaction_emojis() as r");
    expect(r).toEqual(REACTIONS.map((x) => x.emoji));
  });

  it("contagem por item da semana (o balão de cada linha)", async () => {
    await comment(beto, "um");
    await comment(ana, "dois");
    await rpc(ana, "toggle_item_reaction", [grupo, WEEK, "artist", item, "🏆"]);
    expect(await rpc(ana, "week_interaction_counts", [grupo, WEEK, "artist"])).toEqual({ [item]: { comments: 2, reactions: 1 } });
    expect(await rpc(ana, "week_interaction_counts", [grupo, WEEK, "track"])).toEqual({});
  });
});

describe("posts do Feed", () => {
  it("membros postam e leem, mais novo primeiro; de fora não", async () => {
    await rpc(beto, "create_post", [grupo, "primeiro", null]);
    await rpc(ana, "create_post", [grupo, "segundo", null]);
    expect((await feed(eva)).map((p) => p.body)).toEqual(["segundo", "primeiro"]);
    await expect(rpc(caio, "create_post", [grupo, "oi", null])).rejects.toThrow("not-member");
    await expect(feed(caio)).rejects.toThrow("not-member");
    await expect(db.as(beto, "select * from public.group_posts")).rejects.toThrow(/permission denied/);
  });

  it(`texto até ${FEED_LIMITS.postMax} caracteres; editar e apagar como nos comentários`, async () => {
    await expect(rpc(beto, "create_post", [grupo, "a".repeat(FEED_LIMITS.postMax + 1), null])).rejects.toThrow("too-long");
    const id = await rpc<string>(beto, "create_post", [grupo, "a".repeat(FEED_LIMITS.postMax), null]);
    await expect(rpc(eva, "edit_post", [id, "não é meu"])).rejects.toThrow("not-allowed");
    await expect(rpc(eva, "delete_post", [id])).rejects.toThrow("not-allowed");
    await rpc(beto, "edit_post", [id, "curto"]);
    await rpc(ana, "delete_post", [id]);
    expect(await feed(ana)).toEqual([]);
  });

  it("anexo: um item da semana", async () => {
    await rpc(beto, "create_post", [grupo, "esse #1 sim me veste", { kind: "item", week: WEEK, category: "artist", itemId: item }]);
    const [p] = await feed(ana);
    expect(p.attachment).toMatchObject({ kind: "item", week: WEEK, category: "artist", item: { name: "IZA" } });
    await expect(rpc(beto, "create_post", [grupo, "x", { kind: "item", week: WEEK, category: "track", itemId: item }])).rejects.toThrow("invalid-attachment");
  });

  it("anexo: só links do open.spotify.com (faixa, álbum, artista, playlist), guardados sem a query", async () => {
    await rpc(beto, "create_post", [grupo, "ouve", { kind: "spotify", url: "https://open.spotify.com/intl-pt/track/4uLU6hMCjMI75M1A2tKUQC?si=abc" }]);
    expect((await feed(ana))[0].attachment).toEqual({ kind: "spotify", url: "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC", title: null, imageUrl: null, artist: null });
    for (const url of [
      "http://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC",
      "https://open.spotify.com.evil.com/track/4uLU6hMCjMI75M1A2tKUQC",
      "https://evil.com/?https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC",
      "https://open.spotify.com/user/4uLU6hMCjMI75M1A2tKUQC",
      "javascript:alert(1)",
    ]) {
      await expect(rpc(beto, "create_post", [grupo, "x", { kind: "spotify", url }])).rejects.toThrow("invalid-spotify");
    }
  });

  it("título e capa do oEmbed: só o servidor grava, e a capa só do CDN do Spotify", async () => {
    const id = await rpc<string>(beto, "create_post", [grupo, "ouve", { kind: "spotify", url: "https://open.spotify.com/album/1A2GTWGtFfWp7KSQTwWOyo" }]);
    await expect(rpc(beto, "set_post_spotify_meta", [id, "Falso", "https://evil.com/x.png"])).rejects.toThrow(/permission denied/);
    await db.admin("select public.set_post_spotify_meta($1, 'CONFESSIONS II', 'https://i.scdn.co/image/abc')", [id]);
    expect((await feed(ana))[0].attachment).toMatchObject({ title: "CONFESSIONS II", imageUrl: "https://i.scdn.co/image/abc" });
    await db.admin("select public.set_post_spotify_meta($1, 'X', 'https://evil.com/x.png')", [id]);
    expect((await feed(ana))[0].attachment?.title).toBe("X");
    expect((await feed(ana))[0]).toMatchObject({ attachment: { imageUrl: null } });
  });

  it("reações no post e @menção", async () => {
    const id = await rpc<string>(beto, "create_post", [grupo, `@${await handleOf(eva)} prepara as reações`, null]);
    expect(await notifications(eva)).toMatchObject([{ kind: "mention", mention: { on: "post" } }]);
    await rpc(ana, "toggle_post_reaction", [id, "😂"]);
    await rpc(eva, "toggle_post_reaction", [id, "😂"]);
    expect((await feed(ana))[0].reactions).toEqual([{ emoji: "😂", count: 2, mine: true }]);
    await expect(rpc(caio, "toggle_post_reaction", [id, "😂"])).rejects.toThrow("not-member");
  });

  it("apagar o post apaga o aviso da menção", async () => {
    const id = await rpc<string>(beto, "create_post", [grupo, `@${await handleOf(eva)} oi`, null]);
    await rpc(beto, "delete_post", [id]);
    expect(await notifications(eva)).toEqual([]);
  });

  it("bloqueio esconde os posts entre as duas pessoas", async () => {
    await rpc(beto, "create_post", [grupo, "do beto", null]);
    await rpc(beto, "block_user", [eva.id]);
    expect(await feed(eva)).toEqual([]);
    expect(await feed(ana)).toHaveLength(1);
  });

  it("denúncia de post e de comentário fica gravada (só membros; não a si mesmo)", async () => {
    const post = await rpc<string>(beto, "create_post", [grupo, "spam", null]);
    const c = await comment(beto, "spam");
    await rpc(ana, "report_content", ["post", post, "spam", null]);
    await rpc(ana, "report_content", ["comment", c, "offensive", "texto"]);
    await expect(rpc(beto, "report_content", ["post", post, "spam", null])).rejects.toThrow("invalid");
    await expect(rpc(caio, "report_content", ["post", post, "spam", null])).rejects.toThrow("invalid");
    const rows = await db.admin<{ target_kind: string; target_user_id: string }>("select target_kind, target_user_id from public.reports order by target_kind");
    expect(rows).toEqual([
      { target_kind: "comment", target_user_id: beto.id },
      { target_kind: "post", target_user_id: beto.id },
    ]);
  });
});

describe("atividade", () => {
  it("entrou, saiu, foi removido e comentou; a criação do grupo não conta", async () => {
    await comment(beto, "A MAIOR MERECEU!");
    await rpc(eva, "leave_group", [grupo]);
    await rpc(caio, "join_group", [codigo]);
    await rpc(ana, "remove_member", [grupo, caio.id]);
    const list = await activity(beto);
    expect(list.map((e) => [e.kind, e.actor?.id, e.detail])).toEqual([
      ["member-left", caio.id, "removed"],
      ["member-joined", caio.id, null],
      ["member-left", eva.id, "left"],
      ["item-comment", beto.id, null],
      ["member-joined", eva.id, null],
      ["member-joined", beto.id, null],
    ]);
    expect(list[3]).toMatchObject({ item: { name: "IZA" }, comment: "A MAIOR MERECEU!" });
  });

  it("apagar o comentário tira o evento; só membros leem; ninguém grava pelo navegador", async () => {
    const id = await comment(beto, "oi");
    await rpc(beto, "delete_item_comment", [id]);
    expect((await activity(ana)).some((e) => e.kind === "item-comment")).toBe(false);
    await expect(activity(caio)).rejects.toThrow("not-member");
    await expect(db.as(ana, "insert into public.group_events (group_id, kind) values ($1, 'chart-closed')", [grupo])).rejects.toThrow(/permission denied/);
  });

  it("os limites do banco são os mesmos do app", async () => {
    const r = await rpc<Record<string, unknown>>("anon", "app_limits");
    expect([r.commentMax, r.postMax, r.activityShown]).toEqual([FEED_LIMITS.commentMax, FEED_LIMITS.postMax, FEED_LIMITS.activityShown]);
  });
});
