/**
 * Fila de sincronização no banco (regras › Last.fm › Sincronização):
 * pegar o próximo trabalho, concluir, adiar (falha temporária), encerrar
 * (falha permanente), progresso e "Tentar novamente" com intervalo mínimo.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "./banco";

let db: TestDb;
let ana: { id: string };
let beto: { id: string };

type Job = { id: number; user_id: string; kind: string; week_id: string | null; attempts: number };

const claim = async () => (await db.admin<Job>("select * from public.claim_sync_job()"))[0] ?? null;
const finish = (id: number, outcome: string, code: string | null = null, message: string | null = null, retryAt: string | null = null) =>
  db.admin("select public.finish_sync_job($1, $2, $3, $4, $5)", [id, outcome, code, message, retryAt]);
const state = async (user: string) =>
  (
    await db.admin<{ status: string; failure_kind: string | null; next_retry_at: string | null; last_success_at: string | null }>(
      "select status, failure_kind, next_retry_at, last_success_at from public.sync_state where user_id = $1",
      [user],
    )
  )[0];
const jobStatus = async (id: number) => (await db.admin<{ status: string }>("select status from private.sync_jobs where id = $1", [id]))[0].status;

beforeEach(async () => {
  db = await createTestDb();
  ana = { id: await db.signUp("ana@univer25.test") };
  beto = { id: await db.signUp("beto@univer25.test") };
  await db.admin("select public.connect_lastfm($1, 'ana.fm', 'sk-a')", [ana.id]);
});

describe("pegar trabalho", () => {
  it("pega o trabalho pronto, marca como em andamento e a pessoa vê 'sincronizando'", async () => {
    const job = await claim();
    expect(job).toMatchObject({ user_id: ana.id, kind: "backfill", attempts: 1 });
    expect(await jobStatus(job!.id)).toBe("running");
    expect((await state(ana.id)).status).toBe("syncing");
    expect(await claim()).toBeNull(); // o mesmo trabalho não sai duas vezes
  });

  it("trabalho adiado só sai na hora marcada", async () => {
    const job = await claim();
    await finish(job!.id, "retry", "11", "Fora do ar", new Date(Date.now() + 60 * 60_000).toISOString());
    expect(await claim()).toBeNull();
    await db.admin("update private.sync_jobs set run_after = now() - interval '1 second'");
    expect(await claim()).toMatchObject({ id: job!.id, attempts: 2 });
  });

  it("trabalho abandonado há mais de 15 min volta para a fila", async () => {
    const job = await claim();
    await db.admin("update private.sync_jobs set started_at = now() - interval '16 minutes' where id = $1", [job!.id]);
    expect(await claim()).toMatchObject({ id: job!.id });
  });

  it("o navegador não mexe na fila", async () => {
    await expect(db.as(ana, "select * from public.claim_sync_job()")).rejects.toThrow(/permission denied/);
    await expect(db.as(ana, "select public.finish_sync_job(1, 'done')")).rejects.toThrow(/permission denied/);
  });
});

describe("fechar trabalho", () => {
  it("concluído: estado 'ok', última sincronização e progresso limpo", async () => {
    const job = await claim();
    await db.admin("update public.sync_state set progress_done = 3, progress_total = 5 where user_id = $1", [ana.id]);
    await finish(job!.id, "done");
    const s = await state(ana.id);
    expect(s).toMatchObject({ status: "ok", failure_kind: null });
    expect(s.last_success_at).not.toBeNull();
    expect(await db.admin("select progress_done, progress_total from public.sync_state where user_id = $1", [ana.id])).toEqual([
      { progress_done: null, progress_total: null },
    ]);
  });

  it("falha temporária: volta para a fila; a pessoa vê o erro, a próxima tentativa e (só ela) a mensagem", async () => {
    const job = await claim();
    const at = new Date(Date.now() + 5 * 60_000).toISOString();
    await finish(job!.id, "retry", "11", "O Last.fm não respondeu.", at);
    expect(await jobStatus(job!.id)).toBe("queued");
    expect(await state(ana.id)).toMatchObject({ status: "error", failure_kind: "temporary" });
    expect(await db.as(ana, "select message from public.sync_error_details")).toEqual([{ message: "O Last.fm não respondeu." }]);
    expect(await db.as(beto, "select message from public.sync_error_details")).toEqual([]);
  });

  it("falha permanente: encerra o trabalho, sem nova tentativa", async () => {
    const job = await claim();
    await finish(job!.id, "failed", "17", "Histórico privado.");
    expect(await jobStatus(job!.id)).toBe("failed");
    expect(await state(ana.id)).toMatchObject({ status: "error", failure_kind: "permanent", next_retry_at: null });
    expect(await claim()).toBeNull();
  });
});

describe("Tentar novamente", () => {
  async function failPermanently() {
    const job = await claim();
    await finish(job!.id, "failed", "17", "Histórico privado.");
  }

  it("só depois de 15 min da última tentativa", async () => {
    await failPermanently();
    await expect(db.as(ana, "select public.request_resync()")).rejects.toThrow("too-soon");
    await db.admin("update public.sync_state set last_attempt_at = now() - interval '16 minutes'");
    await db.as(ana, "select public.request_resync()");
    expect((await state(ana.id)).status).toBe("queued");
    expect(await claim()).toMatchObject({ user_id: ana.id, kind: "backfill" });
  });

  it("falha temporária: o trabalho adiado volta já, sem criar outro", async () => {
    const job = await claim();
    await finish(job!.id, "retry", "11", "x", new Date(Date.now() + 6 * 3600_000).toISOString());
    await db.admin("update public.sync_state set last_attempt_at = now() - interval '16 minutes'");
    await db.as(ana, "select public.request_resync()");
    expect(await claim()).toMatchObject({ id: job!.id });
    expect(await db.admin("select count(*)::int as n from private.sync_jobs")).toEqual([{ n: 1 }]);
  });

  it("só com falha, só com o Last.fm conectado e só para si mesma", async () => {
    await expect(db.as(ana, "select public.request_resync()")).rejects.toThrow("not-failed");
    await expect(db.as(beto, "select public.request_resync()")).rejects.toThrow("not-connected");
    await expect(db.as("anon", "select public.request_resync()")).rejects.toThrow(/permission denied/);
  });
});

describe("progresso visível", () => {
  it("quem vê o estado vê o progresso (amigo ou grupo); quem é de fora, não", async () => {
    await db.admin("update public.sync_state set progress_done = 2, progress_total = 5 where user_id = $1", [ana.id]);
    expect(await db.as(ana, "select progress_done, progress_total from public.sync_state")).toEqual([{ progress_done: 2, progress_total: 5 }]);
    expect(await db.as(beto, "select * from public.sync_state where user_id = $1", [ana.id])).toEqual([]);
  });
});

describe("sessão do Last.fm", () => {
  it("só o servidor lê a sessão, pela função", async () => {
    expect(await db.admin("select public.lastfm_session_key($1) as k", [ana.id])).toEqual([{ k: "sk-a" }]);
    await expect(db.as(ana, "select public.lastfm_session_key($1)", [ana.id])).rejects.toThrow(/permission denied/);
  });
});
