/**
 * Fase 3, fatia 1 (regras › Social da Fase 3 › Bloquear e denunciar; Amizade e perfil):
 * desfazer amizade, bloquear (corta o contato social, não muda o grupo) e denunciar.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { REPORT_LIMITS } from "@/domain/constants";
import { REPORT_REASONS } from "@/data/report-reasons";
import { createTestDb, type TestDb } from "./banco";

let db: TestDb;
let ana: { id: string };
let beto: { id: string };
let caio: { id: string };

const rpc = (who: { id: string }, fn: string, args: unknown[] = []) =>
  db.as(who, `select public.${fn}(${args.map((_, i) => `$${i + 1}`).join(", ")})`, args);
const count = async (who: { id: string }, sql: string, params: unknown[] = []) => (await db.as(who, sql, params)).length;

async function befriend(a: { id: string }, b: { id: string }) {
  await rpc(a, "send_friend_request", [b.id]);
  await rpc(b, "send_friend_request", [a.id]);
}

beforeEach(async () => {
  db = await createTestDb();
  ana = { id: await db.signUp("ana@univer25.test") };
  beto = { id: await db.signUp("beto@univer25.test") };
  caio = { id: await db.signUp("caio@univer25.test") };
});

describe("desfazer amizade", () => {
  it("qualquer um dos dois desfaz; o perfil completo deixa de abrir", async () => {
    await befriend(ana, beto);
    expect(await count(ana, "select * from public.profile_details where user_id = $1", [beto.id])).toBe(1);
    await rpc(beto, "unfriend", [ana.id]);
    expect(await count(ana, "select * from public.friendships")).toBe(0);
    expect(await count(ana, "select * from public.profile_details where user_id = $1", [beto.id])).toBe(0);
  });

  it("não desfaz pedido pendente nem amizade dos outros", async () => {
    await rpc(ana, "send_friend_request", [beto.id]);
    await expect(rpc(ana, "unfriend", [beto.id])).rejects.toThrow("invalid");
    await rpc(beto, "send_friend_request", [ana.id]);
    await expect(rpc(caio, "unfriend", [ana.id])).rejects.toThrow("invalid");
    expect(await count(ana, "select * from public.friendships where status = 'accepted'")).toBe(1);
  });
});

describe("bloquear", () => {
  it("desfaz amizade e pedidos e impede novos pedidos nas duas direções", async () => {
    await befriend(ana, beto);
    await rpc(ana, "block_user", [beto.id]);
    expect(await count(ana, "select * from public.friendships")).toBe(0);
    await expect(rpc(beto, "send_friend_request", [ana.id])).rejects.toThrow("invalid");
    await expect(rpc(ana, "send_friend_request", [beto.id])).rejects.toThrow("invalid");
  });

  it("só quem bloqueou vê o bloqueio na tabela; my_blocks mostra os dois lados", async () => {
    await rpc(ana, "block_user", [beto.id]);
    expect(await count(ana, "select * from public.user_blocks")).toBe(1);
    expect(await count(beto, "select * from public.user_blocks")).toBe(0);
    const [{ r: deAna }] = await db.as<{ r: { blocked: { id: string; handle: string }[]; blockedBy: string[] } }>(ana, "select public.my_blocks() as r");
    expect(deAna.blocked.map((b) => b.id)).toEqual([beto.id]);
    expect(deAna.blocked[0].handle).toMatch(/^bet/);
    expect(deAna.blockedBy).toEqual([]);
    const [{ r: deBeto }] = await db.as<{ r: { blocked: unknown[]; blockedBy: string[] } }>(beto, "select public.my_blocks() as r");
    expect(deBeto).toEqual({ blocked: [], blockedBy: [ana.id] });
  });

  it("ninguém grava direto na tabela nem bloqueia a si mesmo", async () => {
    await expect(db.as(ana, "insert into public.user_blocks (blocker_id, blocked_id) values ($1, $2)", [ana.id, beto.id])).rejects.toThrow(/permission denied/);
    await expect(rpc(ana, "block_user", [ana.id])).rejects.toThrow("invalid");
  });

  it("desbloquear libera um novo pedido (a amizade não volta sozinha)", async () => {
    await befriend(ana, beto);
    await rpc(ana, "block_user", [beto.id]);
    await rpc(ana, "unblock_user", [beto.id]);
    expect(await count(ana, "select * from public.user_blocks")).toBe(0);
    expect(await count(ana, "select * from public.friendships")).toBe(0);
    await rpc(beto, "send_friend_request", [ana.id]);
    expect(await count(ana, "select * from public.friendships where status = 'pending'")).toBe(1);
  });

  it("quem foi bloqueado não desfaz o bloqueio", async () => {
    await rpc(ana, "block_user", [beto.id]);
    await rpc(beto, "unblock_user", [ana.id]);
    const [{ r }] = await db.as<{ r: { blockedBy: string[] } }>(beto, "select public.my_blocks() as r");
    expect(r.blockedBy).toEqual([ana.id]);
  });

  it("num grupo em comum, os rankings continuam visíveis (o chart não muda)", async () => {
    const [{ g }] = await db.as<{ g: { id: string; inviteCode: string } }>(ana, "select public.create_group('Grupo', '', '2025-01-03', 10) as g");
    const [{ code }] = await db.admin<{ code: string }>("select code from public.group_invites where group_id = $1", [g.id]);
    await db.as(ana, "select public.set_entries_open($1, true)", [g.id]);
    await rpc(beto, "join_group", [code]);
    await db.admin("insert into public.weeks (id, start_at, end_at, status) values ('2025-01-03', '2025-01-03 03:00', '2025-01-10 03:00', 'closed') on conflict do nothing");
    await db.admin("insert into public.user_weekly_rankings (user_id, week_id, category, status) values ($1, '2025-01-03', 'artist', 'empty')", [beto.id]);
    await rpc(ana, "block_user", [beto.id]);
    expect(await count(ana, "select * from public.user_weekly_rankings where user_id = $1", [beto.id])).toBe(1);
    expect(await count(ana, "select * from public.group_members where user_id = $1 and left_at is null", [beto.id])).toBe(1);
  });

  it("visitante não chama nada disso", async () => {
    for (const sql of ["select public.my_blocks()", `select public.block_user('${beto.id}')`, `select public.unfriend('${beto.id}')`]) {
      await expect(db.as("anon", sql)).rejects.toThrow(/permission denied/);
    }
  });
});

describe("denunciar", () => {
  it("grava a denúncia, que ninguém lê pelo navegador", async () => {
    await rpc(ana, "report_user", [beto.id, "spam", "  links de golpe  "]);
    const rows = await db.admin<{ reason: string; details: string; target_kind: string }>("select reason, details, target_kind from public.reports");
    expect(rows).toEqual([{ reason: "spam", details: "links de golpe", target_kind: "user" }]);
    await expect(db.as(ana, "select * from public.reports")).rejects.toThrow(/permission denied/);
    await expect(db.as(beto, "select * from public.reports")).rejects.toThrow(/permission denied/);
  });

  it("aceita todos os motivos de src/data e recusa os outros", async () => {
    for (const r of REPORT_REASONS) await rpc(ana, "report_user", [beto.id, r.code, null]);
    await expect(rpc(ana, "report_user", [beto.id, "chato", null])).rejects.toThrow("invalid-reason");
    await expect(rpc(ana, "report_user", [ana.id, "spam", null])).rejects.toThrow("invalid");
  });

  it("texto longo e excesso no dia são recusados", async () => {
    await expect(rpc(ana, "report_user", [beto.id, "other", "x".repeat(REPORT_LIMITS.detailsMax + 1)])).rejects.toThrow("too-long");
    for (let i = 0; i < REPORT_LIMITS.perDay; i++) await rpc(ana, "report_user", [beto.id, "other", null]);
    await expect(rpc(ana, "report_user", [beto.id, "other", null])).rejects.toThrow("too-many");
  });

  it("o banco usa os mesmos limites de src/domain/constants.ts", async () => {
    const [{ r }] = await db.as<{ r: Record<string, unknown> }>("anon", "select public.app_limits() as r");
    expect(r).toMatchObject({ reportsPerDay: REPORT_LIMITS.perDay, reportDetailsMax: REPORT_LIMITS.detailsMax });
  });
});

describe("conta apagada", () => {
  it("leva os bloqueios e as denúncias feitas pela pessoa", async () => {
    await rpc(ana, "block_user", [beto.id]);
    await rpc(caio, "block_user", [ana.id]);
    await rpc(ana, "report_user", [beto.id, "spam", null]);
    await rpc(beto, "report_user", [ana.id, "spam", null]);
    await db.deleteAuthUser(ana.id);
    expect(await db.admin("select * from public.user_blocks")).toHaveLength(0);
    const reports = await db.admin<{ reporter_id: string }>("select reporter_id from public.reports");
    expect(reports.map((r) => r.reporter_id)).toEqual([beto.id]);
  });
});
