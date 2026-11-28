/**
 * Fase 3, lote D, fatia 13 (decidido em 28/11/2026): novo código de convite
 * (só o administrador; o antigo para na hora) e exportação dos dados (JSON, só os da pessoa).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "./banco";

let db: TestDb;
let ana: { id: string }; // administradora
let beto: { id: string }; // membro
let caio: { id: string }; // de fora
let grupo: string;

async function rpc<T = unknown>(who: { id: string } | "anon", fn: string, args: unknown[] = []): Promise<T> {
  const params = args.map((_, i) => `$${i + 1}`).join(", ");
  const rows = await db.as<{ r: T }>(who, `select public.${fn}(${params}) as r`, args);
  return rows[0].r;
}
const codeOf = async () => (await db.admin<{ code: string }>("select code from public.group_invites where group_id = $1", [grupo]))[0].code;

beforeEach(async () => {
  db = await createTestDb();
  ana = { id: await db.signUp("ana@univer25.test") };
  beto = { id: await db.signUp("beto@univer25.test") };
  caio = { id: await db.signUp("caio@univer25.test") };
  grupo = (await rpc<{ id: string }>(ana, "create_group", ["Univerzais", null, "2026-10-16", 10])).id;
  await rpc(beto, "join_group", [await codeOf()]);
});

describe("novo código de convite", () => {
  it("o administrador gera outro; o antigo para de funcionar e o novo funciona", async () => {
    const antigo = await codeOf();
    const novo = await rpc<string>(ana, "regenerate_invite_code", [grupo]);
    expect(novo).not.toBe(antigo);
    expect(novo).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(await codeOf()).toBe(novo);
    await expect(rpc(caio, "join_group", [antigo])).rejects.toThrow("invalid-invite");
    await rpc(caio, "join_group", [novo]);
  });

  it("membro comum, quem é de fora e visitante não geram", async () => {
    await expect(rpc(beto, "regenerate_invite_code", [grupo])).rejects.toThrow("not-allowed");
    await expect(rpc(caio, "regenerate_invite_code", [grupo])).rejects.toThrow("not-allowed");
    await expect(rpc("anon", "regenerate_invite_code", [grupo])).rejects.toThrow(/permission denied/);
  });
});

describe("exportação dos dados", () => {
  it("traz o perfil, os grupos, as amizades e o que a pessoa escreveu", async () => {
    await rpc(beto, "send_friend_request", [ana.id]);
    await rpc(beto, "create_post", [grupo, "meu post", null]);
    const data = await rpc<Record<string, unknown>>(beto, "export_my_data");
    expect(data).toMatchObject({
      profile: { id: beto.id },
      privacy: { showTopInPreview: false, friendRequests: "everyone" },
      lastfm: null,
      groups: [{ name: "Univerzais", role: "member", leftAt: null }],
      friends: [{ status: "pending", direction: "sent" }],
      posts: [{ group: "Univerzais", body: "meu post" }],
      weeklyRankings: [],
      comments: [],
      reactions: [],
      blocked: [],
      reportsMade: [],
    });
    // De outras pessoas, só o @.
    expect(Object.keys((data.friends as object[])[0]).sort()).toEqual(["direction", "handle", "since", "status"]);
  });

  it("cada um exporta só o que é seu; visitante não exporta", async () => {
    await rpc(ana, "create_post", [grupo, "post da ana", null]);
    const deBeto = await rpc<{ posts: unknown[]; profile: { id: string } }>(beto, "export_my_data");
    expect(deBeto.profile.id).toBe(beto.id);
    expect(deBeto.posts).toEqual([]);
    await expect(rpc("anon", "export_my_data")).rejects.toThrow(/permission denied/);
  });

  it("inclui os rankings semanais com nome do item", async () => {
    await db.admin("insert into public.weeks (id, start_at, end_at, status) values ('2026-11-20', '2026-11-20 03:00', '2026-11-27 03:00', 'closed')");
    const [{ id: item }] = await db.admin<{ id: string }>("insert into public.items (category, name, normalized_name) values ('artist', 'IZA', 'iza') returning id");
    await db.admin("insert into public.user_weekly_rankings (user_id, week_id, category) values ($1, '2026-11-20', 'artist')", [beto.id]);
    await db.admin("insert into public.user_ranking_entries (user_id, week_id, category, item_id, position, plays) values ($1, '2026-11-20', 'artist', $2, 1, 42)", [beto.id, item]);
    const data = await rpc<{ weeklyRankings: unknown[] }>(beto, "export_my_data");
    expect(data.weeklyRankings).toEqual([{ week: "2026-11-20", category: "artist", position: 1, name: "IZA", artist: null, plays: 42 }]);
  });
});
