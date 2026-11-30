/**
 * Fase 3, fatia 2 (regras › Social da Fase 3 › Notificações): pedido de amizade
 * (recebido e aceito) e chart fechado; só o dono lê; "lidas"; limpeza de 90 dias.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { NOTIFICATIONS } from "@/domain/constants";
import { addDays } from "@/domain/week-calendar";
import { createTestDb, type TestDb } from "./banco";

let db: TestDb;
let ana: { id: string };
let beto: { id: string };
let caio: { id: string };

interface Listed {
  id: string;
  kind: string;
  period?: string | null;
  readAt: string | null;
  week: string | null;
  actor: { id: string; displayName: string } | null;
  group: { slug: string; name: string } | null;
}

const rpc = (who: { id: string }, fn: string, args: unknown[] = []) =>
  db.as(who, `select public.${fn}(${args.map((_, i) => `$${i + 1}`).join(", ")})`, args);
const list = async (who: { id: string }) => (await db.as<{ r: Listed[] }>(who, "select public.list_notifications() as r"))[0].r;

/** Sexta-feira de uma semana que terminou há pouco (dentro do prazo do aviso). */
function recentFriday(): string {
  const d = new Date();
  const back = ((d.getUTCDay() - 5 + 7) % 7) + 7;
  return addDays(d.toISOString().slice(0, 10), -back);
}

beforeEach(async () => {
  db = await createTestDb();
  ana = { id: await db.signUp("ana@univer25.test") };
  beto = { id: await db.signUp("beto@univer25.test") };
  caio = { id: await db.signUp("caio@univer25.test") };
});

describe("pedido de amizade", () => {
  it("quem recebe é avisado; ao aceitar, o aviso some e quem pediu é avisado", async () => {
    await rpc(ana, "send_friend_request", [beto.id]);
    const [pedido] = await list(beto);
    expect(pedido).toMatchObject({ kind: "friend-request", readAt: null, actor: { id: ana.id } });
    expect(await list(ana)).toEqual([]);

    const [{ id }] = await db.as<{ id: string }>(beto, "select id from public.friendships");
    await rpc(beto, "accept_friend_request", [id]);
    expect(await list(beto)).toEqual([]);
    expect((await list(ana)).map((n) => [n.kind, n.actor?.id])).toEqual([["friend-accepted", beto.id]]);
  });

  it("pedido dos dois lados vira amizade e avisa quem pediu primeiro", async () => {
    await rpc(ana, "send_friend_request", [beto.id]);
    await rpc(beto, "send_friend_request", [ana.id]);
    expect(await list(beto)).toEqual([]);
    expect((await list(ana)).map((n) => n.kind)).toEqual(["friend-accepted"]);
  });

  it("recusar ou cancelar apaga o aviso do pedido", async () => {
    await rpc(ana, "send_friend_request", [beto.id]);
    const [{ id }] = await db.as<{ id: string }>(ana, "select id from public.friendships");
    await rpc(ana, "remove_friend_request", [id]);
    expect(await list(beto)).toEqual([]);
  });

  it("bloquear apaga os avisos entre as duas pessoas", async () => {
    await rpc(ana, "send_friend_request", [beto.id]);
    await rpc(beto, "block_user", [ana.id]);
    expect(await list(beto)).toEqual([]);
    expect(await db.admin("select * from public.notifications")).toHaveLength(0);
  });
});

describe("leitura", () => {
  it("só o dono lê; ninguém grava pelo navegador; abrir o painel marca como lidas", async () => {
    await rpc(ana, "send_friend_request", [beto.id]);
    expect(await db.as(caio, "select * from public.notifications")).toHaveLength(0);
    expect(await db.as(beto, "select * from public.notifications")).toHaveLength(1);
    await expect(
      db.as(caio, "insert into public.notifications (user_id, kind) values ($1, 'chart-closed')", [beto.id]),
    ).rejects.toThrow(/permission denied/);
    await expect(db.as(beto, "update public.notifications set read_at = now()")).rejects.toThrow(/permission denied/);

    await rpc(caio, "mark_notifications_read");
    expect((await list(beto))[0].readAt).toBeNull();
    await rpc(beto, "mark_notifications_read");
    expect((await list(beto))[0].readAt).not.toBeNull();
  });

  it("mostra no máximo as 30 mais recentes", async () => {
    await db.admin(
      `insert into public.notifications (user_id, kind, actor_id, created_at)
       select $1, 'friend-accepted', $2, now() - make_interval(mins => g) from generate_series(1, 40) g`,
      [beto.id, ana.id],
    );
    expect(await list(beto)).toHaveLength(NOTIFICATIONS.shown);
  });

  it("visitante não lê nem marca", async () => {
    await expect(db.as("anon", "select public.list_notifications()")).rejects.toThrow(/permission denied/);
    await expect(db.as("anon", "select public.mark_notifications_read()")).rejects.toThrow(/permission denied/);
  });
});

describe("chart fechado", () => {
  let grupo: string;
  let item: string;

  beforeEach(async () => {
    const [g] = await db.as<{ r: { id: string } }>(ana, "select public.create_group('Grupo', null, '2025-01-03', 10) as r");
    grupo = g.r.id;
    const [{ code }] = await db.admin<{ code: string }>("select code from public.group_invites where group_id = $1", [grupo]);
    await db.as(ana, "select public.set_entries_open($1, true)", [grupo]);
    await rpc(beto, "join_group", [code]);
    [{ id: item }] = await db.admin<{ id: string }>("insert into public.items (category, name, normalized_name) values ('artist', 'IZA', 'iza') returning id");
  });

  async function freeze(friday: string, categories = ["artist", "track", "album"]) {
    await db.admin(
      "insert into public.weeks (id, start_at, end_at, status) values ($1, $1::date + time '03:00', $1::date + 7 + time '03:00', 'closed') on conflict do nothing",
      [friday],
    );
    for (const c of categories) {
      await db.admin("select public.save_group_week_chart($1, $2, $3, $4, '[]', '{}', true)", [
        grupo,
        friday,
        c,
        c === "artist" ? JSON.stringify([{ itemId: item, position: 1, points: 25, plays: 9, movement: "new", peak: 1, weeksOnChart: 1, listeners: [] }]) : "[]",
      ]);
    }
  }

  it("avisa os membros ativos uma vez, quando as 3 categorias congelam", async () => {
    const friday = recentFriday();
    await freeze(friday, ["artist", "track"]);
    expect(await list(ana)).toEqual([]);
    await freeze(friday, ["album"]);
    const [aviso] = await list(beto);
    expect(aviso).toMatchObject({ kind: "chart-closed", week: friday, group: { slug: "grupo", name: "Grupo" }, actor: null });
    expect((await list(ana)).filter((n) => n.kind === "chart-closed")).toHaveLength(1);
    expect(await list(caio)).toEqual([]);
  });

  it("especial: a última semana do período avisa (mês, meio e fim de ano)", async () => {
    const closed = async (friday: string) =>
      (await db.admin<{ r: string[] }>("select private.special_periods_closed_by($1::date) as r", [friday]))[0].r;
    expect(await closed("2026-11-13")).toEqual([]); // fecha 19/11
    expect(await closed("2026-11-20")).toEqual(["mensal-2026-11"]); // fecha 26/11
    expect(await closed("2026-06-19")).toEqual(["mensal-2026-06", "meio-do-ano-2026"]); // fecha 25/06
    expect(await closed("2026-12-25")).toEqual(["mensal-2026-12", "fim-de-ano-2026"]); // fecha 31/12
  });

  it("especial: a última semana do mês avisa uma vez cada membro ativo", async () => {
    const friday = recentFriday();
    await freeze(friday);
    const specials = (await list(beto)).filter((n) => n.kind === "special-chart");
    const expected = (await db.admin<{ r: string[] }>("select private.special_periods_closed_by($1::date) as r", [friday]))[0].r;
    expect(specials.map((n) => n.period).sort()).toEqual([...expected].sort());
  });

  it("semanas antigas gravadas de uma vez não avisam", async () => {
    await freeze("2025-01-03");
    expect(await db.admin("select * from public.notifications")).toHaveLength(0);
  });

  it("quem saiu do grupo não é avisado", async () => {
    await rpc(beto, "leave_group", [grupo]);
    await freeze(recentFriday());
    expect(await list(beto)).toEqual([]);
    expect((await list(ana)).filter((n) => n.kind === "chart-closed")).toHaveLength(1);
  });
});

describe("limpeza", () => {
  it("apaga as de mais de 90 dias (só o servidor)", async () => {
    await db.admin(
      `insert into public.notifications (user_id, kind, actor_id, created_at) values
       ($1, 'friend-accepted', $2, now() - interval '91 days'), ($1, 'friend-accepted', $2, now() - interval '89 days')`,
      [beto.id, ana.id],
    );
    expect(await db.admin("select public.purge_old_notifications() as n")).toEqual([{ n: 1 }]);
    await expect(db.as(beto, "select public.purge_old_notifications()")).rejects.toThrow(/permission denied/);
  });

  it("o banco usa os mesmos valores de src/domain/constants.ts", async () => {
    const [{ r }] = await db.as<{ r: Record<string, unknown> }>("anon", "select public.app_limits() as r");
    expect(r).toMatchObject({
      notificationsShown: NOTIFICATIONS.shown,
      notificationRetentionDays: NOTIFICATIONS.retentionDays,
      chartClosedNotifyDays: NOTIFICATIONS.chartClosedNotifyDays,
    });
  });
});
