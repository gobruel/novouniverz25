/**
 * Conexão com o Last.fm no banco (regras › Last.fm): só o servidor conecta
 * (depois da autorização), um perfil do Last.fm por conta, a primeira conexão
 * põe o histórico na fila e a própria pessoa desconecta.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "./banco";

let db: TestDb;
let ana: { id: string };
let beto: { id: string };

const connect = (user: string, name: string, sk = "sk") =>
  db.admin("select public.connect_lastfm($1, $2, $3)", [user, name, sk]);
const jobs = (user: string) =>
  db.admin<{ kind: string; status: string }>("select kind, status from private.sync_jobs where user_id = $1 order by id", [user]);
const state = async (user: string) =>
  (await db.admin<{ status: string; failure_kind: string | null }>("select status, failure_kind from public.sync_state where user_id = $1", [user]))[0];

beforeEach(async () => {
  db = await createTestDb();
  ana = { id: await db.signUp("ana@univer25.test") };
  beto = { id: await db.signUp("beto@univer25.test") };
});

describe("conectar o Last.fm", () => {
  it("o servidor conecta: guarda o perfil, a sessão (privada) e põe o histórico na fila", async () => {
    await connect(ana.id, "ana.fm", "sessao-1");
    expect(await db.admin("select username from public.lastfm_connections where user_id = $1", [ana.id])).toEqual([{ username: "ana.fm" }]);
    expect(await db.admin("select session_key from private.lastfm_sessions where user_id = $1", [ana.id])).toEqual([{ session_key: "sessao-1" }]);
    expect(await jobs(ana.id)).toEqual([{ kind: "backfill", status: "queued" }]);
    expect(await state(ana.id)).toEqual({ status: "queued", failure_kind: null });
  });

  it("o navegador não pode conectar (só depois da autorização, pelo servidor)", async () => {
    await expect(db.as(ana, "select public.connect_lastfm($1, 'ana.fm', 'sk')", [ana.id])).rejects.toThrow(/permission denied/);
    await expect(db.as("anon", "select public.connect_lastfm($1, 'ana.fm', 'sk')", [ana.id])).rejects.toThrow(/permission denied/);
  });

  it("um perfil do Last.fm fica ligado a uma conta só (sem diferenciar maiúsculas)", async () => {
    await connect(ana.id, "ana.fm");
    await expect(connect(beto.id, "ANA.FM")).rejects.toThrow("lastfm-taken");
  });

  it("ninguém além do servidor lê a sessão", async () => {
    await connect(ana.id, "ana.fm");
    await expect(db.as(ana, "select * from private.lastfm_sessions")).rejects.toThrow(/permission denied/);
  });

  it("reconectar o mesmo perfil não duplica a busca e tira o erro", async () => {
    await connect(ana.id, "ana.fm");
    await db.admin("update public.sync_state set status = 'error', failure_kind = 'permanent' where user_id = $1", [ana.id]);
    await db.admin("insert into public.sync_error_details (user_id, error_code, message) values ($1, '9', 'Sessão inválida')", [ana.id]);
    await connect(ana.id, "Ana.fm", "sessao-2");
    expect(await jobs(ana.id)).toEqual([{ kind: "backfill", status: "queued" }]);
    expect(await state(ana.id)).toEqual({ status: "queued", failure_kind: null });
    expect(await db.admin("select * from public.sync_error_details where user_id = $1", [ana.id])).toEqual([]);
  });

  it("trocar de perfil do Last.fm busca o histórico do perfil novo", async () => {
    await connect(ana.id, "ana.fm");
    await db.admin("update private.sync_jobs set status = 'done' where user_id = $1", [ana.id]);
    await connect(ana.id, "outra.ana");
    expect(await jobs(ana.id)).toEqual([
      { kind: "backfill", status: "done" },
      { kind: "backfill", status: "queued" },
    ]);
  });
});

describe("desconectar o Last.fm", () => {
  it("a própria pessoa desconecta: some a conexão, a sessão e a fila; o perfil fica livre", async () => {
    await connect(ana.id, "ana.fm");
    await db.as(ana, "select public.disconnect_lastfm()");
    expect(await db.admin("select * from public.lastfm_connections where user_id = $1", [ana.id])).toEqual([]);
    expect(await db.admin("select * from private.lastfm_sessions where user_id = $1", [ana.id])).toEqual([]);
    expect(await jobs(ana.id)).toEqual([]);
    expect(await state(ana.id)).toEqual({ status: "idle", failure_kind: null });
    await connect(beto.id, "ana.fm"); // agora pode ir para outra conta
  });

  it("só desconecta a si mesma", async () => {
    await connect(ana.id, "ana.fm");
    await db.as(beto, "select public.disconnect_lastfm()");
    expect(await db.admin("select username from public.lastfm_connections")).toEqual([{ username: "ana.fm" }]);
    await expect(db.as("anon", "select public.disconnect_lastfm()")).rejects.toThrow(/permission denied/);
  });
});
