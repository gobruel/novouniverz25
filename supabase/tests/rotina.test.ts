/**
 * Rotina semanal no banco: abrir a semana (fila uma vez por pessoa),
 * fechar sem dados depois do prazo, gravar o chart congelado e fechar a semana.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "./banco";

let db: TestDb;
let ana: { id: string };
let beto: { id: string };
let grupo: string;
let item: string;
const WEEK = "2026-11-20";

beforeEach(async () => {
  db = await createTestDb();
  ana = { id: await db.signUp("ana@univer25.test") };
  beto = { id: await db.signUp("beto@univer25.test") };
  await db.admin("select public.connect_lastfm($1, 'ana.fm', 'sk')", [ana.id]);
  await db.admin("update private.sync_jobs set status = 'done'"); // histórico já buscado
  await db.admin("update public.sync_state set status = 'ok'");
  const [g] = await db.as<{ r: { id: string } }>(ana, "select public.create_group('Grupo', null, '2026-11-13', 10) as r");
  grupo = g.r.id;
  [{ id: item }] = await db.admin<{ id: string }>("insert into public.items (category, name, normalized_name) values ('artist', 'IZA', 'iza') returning id");
});

describe("abrir a semana", () => {
  it("cria a semana em fechamento e põe na fila só quem está conectado, uma vez", async () => {
    expect(await db.admin("select public.open_week($1) as n", [WEEK])).toEqual([{ n: 1 }]);
    expect(await db.admin("select status, start_at from public.weeks where id = $1", [WEEK])).toEqual([
      { status: "closing", start_at: new Date("2026-11-20T03:00:00Z") },
    ]);
    expect(await db.admin("select kind, status from private.sync_jobs where week_id = $1", [WEEK])).toEqual([{ kind: "weekly", status: "queued" }]);
    expect(await db.admin("select status from public.sync_state where user_id = $1", [ana.id])).toEqual([{ status: "queued" }]);
    expect(await db.admin("select public.open_week($1) as n", [WEEK])).toEqual([{ n: 0 }]);
  });

  it("conexão com a busca desligada (contas fictícias da semente) não entra na fila", async () => {
    await db.admin("update public.lastfm_connections set sync_enabled = false");
    expect(await db.admin("select public.open_week($1) as n", [WEEK])).toEqual([{ n: 0 }]);
  });

  it("só sextas; e o navegador não abre semanas", async () => {
    await expect(db.admin("select public.open_week('2026-11-21')")).rejects.toThrow("invalid");
    await expect(db.as(ana, "select public.open_week($1)", [WEEK])).rejects.toThrow(/permission denied/);
  });
});

describe("prazo de 48 h", () => {
  it("quem não terminou fecha a semana sem dados e a busca daquela semana para", async () => {
    await db.admin("select public.open_week($1)", [WEEK]);
    await db.admin("select public.mark_week_unavailable($1, $2)", [ana.id, WEEK]);
    expect(await db.admin("select category, status from public.user_weekly_rankings where user_id = $1 order by category", [ana.id])).toEqual([
      { category: "album", status: "failed" },
      { category: "artist", status: "failed" },
      { category: "track", status: "failed" },
    ]);
    expect(await db.admin("select status from private.sync_jobs where week_id = $1", [WEEK])).toEqual([{ status: "failed" }]);
  });
});

describe("chart do grupo", () => {
  const save = (frozen = true) =>
    db.admin("select public.save_group_week_chart($1, $2, 'artist', $3, $4, $5, $6)", [
      grupo,
      WEEK,
      JSON.stringify([{ itemId: item, position: 1, points: 25, plays: 9, movement: "new", delta: null, peak: 1, weeksOnChart: 1, listeners: [{ userId: ana.id, plays: 9 }] }]),
      JSON.stringify([{ userId: ana.id, hadData: true }]),
      JSON.stringify({ debuts: 1, climbers: 0, dropouts: 0, totalPlays: 9 }),
      frozen,
    ]);

  beforeEach(async () => {
    await db.admin("select public.open_week($1)", [WEEK]);
  });

  it("grava chart, itens, ouvintes e quem contou, já congelado", async () => {
    await save();
    expect(await db.admin("select status, frozen from public.group_week_charts")).toEqual([{ status: "closed", frozen: true }]);
    expect(await db.admin("select position, points::float as points, plays, movement from public.group_chart_entries")).toEqual([
      { position: 1, points: 25, plays: 9, movement: "new" },
    ]);
    expect(await db.admin("select user_id, plays from public.group_chart_listeners")).toEqual([{ user_id: ana.id, plays: 9 }]);
    expect(await db.admin("select had_data from public.group_week_members")).toEqual([{ had_data: true }]);
    // Membro do grupo vê; quem é de fora, não.
    expect(await db.as(ana, "select count(*)::int as n from public.group_chart_entries")).toEqual([{ n: 1 }]);
    expect(await db.as(beto, "select count(*)::int as n from public.group_chart_entries")).toEqual([{ n: 0 }]);
  });

  it("chart congelado não é regravado", async () => {
    await save();
    await expect(save()).rejects.toThrow("frozen-week");
  });

  it("fechar a semana", async () => {
    await db.admin("select public.close_week($1)", [WEEK]);
    expect(await db.admin("select status from public.weeks where id = $1", [WEEK])).toEqual([{ status: "closed" }]);
    expect(await db.admin("select public.open_week($1) as n", [WEEK])).toEqual([{ n: 0 }]);
  });
});
