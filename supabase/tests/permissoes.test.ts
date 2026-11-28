/**
 * Testes de permissão: a tabela "quem pode ver o quê"
 * (docs/regras-do-univer25.md › Privacidade e exclusão) aplicada no banco.
 * Cada teste roda como o navegador de uma pessoa (papel authenticated ou anon),
 * com as mesmas migrações do Supabase.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { LIMITS, CHART_SIZES, MIN_GROUP_START_DATE, PROFILE_LIMITS, SYNC_RETRY } from "@/domain/constants";
import { createTestDb, type TestDb } from "./banco";

let db: TestDb;
let ana: { id: string }; // administradora do Univerzais (iniciado)
let beto: { id: string }; // membro do Univerzais
let caio: { id: string }; // amigo da Ana, fora do grupo
let duda: { id: string }; // usuária de fora
let eva: { id: string }; // saiu do Univerzais
let grupo: string;
let codigo: string;

const WEEK = "2026-11-13";

async function rpc<T = unknown>(who: { id: string } | "anon", fn: string, args: unknown[] = []): Promise<T> {
  const params = args.map((_, i) => `$${i + 1}`).join(", ");
  const rows = await db.as<{ r: T }>(who, `select public.${fn}(${params}) as r`, args);
  return rows[0].r;
}

async function count(who: { id: string } | "anon", sql: string, params: unknown[] = []) {
  return (await db.as(who, sql, params)).length;
}

/** Rankings do usuário guardados pelo servidor. */
async function seedRanking(userId: string) {
  await db.admin(
    `insert into public.weeks (id, start_at, end_at, status) values ($1, $1::date + time '03:00', $1::date + 7 + time '03:00', 'closed')
     on conflict do nothing`,
    [WEEK],
  );
  const [item] = await db.admin<{ id: string }>(
    "insert into public.items (category, name, normalized_name) values ('artist', 'Beyoncé', 'beyonce') returning id",
  );
  await db.admin("insert into public.user_weekly_rankings (user_id, week_id, category) values ($1, $2, 'artist')", [userId, WEEK]);
  await db.admin(
    "insert into public.user_ranking_entries (user_id, week_id, category, item_id, position, plays) values ($1, $2, 'artist', $3, 1, 42)",
    [userId, WEEK, item.id],
  );
}

beforeEach(async () => {
  db = await createTestDb();
  ana = { id: await db.signUp("ana@univer25.test") };
  beto = { id: await db.signUp("beto@univer25.test") };
  caio = { id: await db.signUp("caio@univer25.test") };
  duda = { id: await db.signUp("duda@univer25.test") };
  eva = { id: await db.signUp("eva@univer25.test") };

  const created = await rpc<{ id: string }>(ana, "create_group", ["Univerzais", "Tudo o que tocou", "2026-10-16", 10]);
  grupo = created.id;
  [{ code: codigo }] = await db.admin<{ code: string }>("select code from public.group_invites where group_id = $1", [grupo]);
  await rpc(beto, "join_group", [codigo]);
  await rpc(eva, "join_group", [codigo]);
  await rpc(eva, "leave_group", [grupo]);
  await rpc(ana, "start_group", [grupo]);

  await rpc(ana, "send_friend_request", [caio.id]);
  await db.admin("update public.friendships set status = 'accepted', accepted_at = now()");

  for (const u of [ana, eva]) await seedRanking(u.id);
  await db.admin("insert into public.lastfm_connections (user_id, username) values ($1, 'ana.fm')", [ana.id]);
  await db.admin(
    "insert into public.sync_state (user_id, status, failure_kind) values ($1, 'error', 'permanent')",
    [ana.id],
  );
  await db.admin("insert into public.sync_error_details (user_id, error_code, message) values ($1, '17', 'Perfil privado')", [ana.id]);
  await db.admin("insert into private.lastfm_sessions (user_id, session_key) values ($1, 'segredo')", [ana.id]);
});

describe("limites", () => {
  it("o banco usa os mesmos limites de src/domain/constants.ts", async () => {
    const [{ r }] = await db.as<{ r: Record<string, unknown> }>("anon", "select public.app_limits() as r");
    expect(r).toMatchObject({
      maxMembersPerGroup: LIMITS.maxMembersPerGroup,
      maxGroupsPerUser: LIMITS.maxGroupsPerUser,
      individualRankingSize: LIMITS.individualRankingSize,
      chartSizes: [...CHART_SIZES],
      minGroupStartDate: MIN_GROUP_START_DATE,
      displayNameMax: PROFILE_LIMITS.displayNameMax,
      handleMin: PROFILE_LIMITS.handleMin,
      handleMax: PROFILE_LIMITS.handleMax,
      syncRetryMinMinutes: SYNC_RETRY.manualMinMinutes,
    });
  });
});

describe("cadastro", () => {
  it("cria o perfil com um @ a partir do e-mail, sem repetir", async () => {
    const id = await db.signUp("ana@outro.test");
    const [p] = await db.admin<{ handle: string; display_name: string }>("select handle, display_name from public.profiles where id = $1", [id]);
    expect(p).toEqual({ handle: "ana2", display_name: "Ana" });
  });

  it("não cria a conta sem a confirmação de idade", async () => {
    await expect(db.signUp("crianca@univer25.test", { ageConfirmed: false })).rejects.toThrow("age-not-confirmed");
  });

  it("nenhuma tabela pública guarda e-mail", async () => {
    const cols = await db.admin("select table_name from information_schema.columns where table_schema = 'public' and column_name ilike '%email%'");
    expect(cols).toEqual([]);
  });
});

describe("visitante (sem login)", () => {
  it("vê a prévia pelo @ exato, e só ela", async () => {
    const preview = await rpc<{ displayName: string; handle: string }>("anon", "get_profile_preview", ["@ANA"]);
    expect(preview).toMatchObject({ displayName: "Ana", handle: "ana" });
    expect(Object.keys(preview).sort()).toEqual(["avatarColor", "avatarUrl", "displayName", "friendRequests", "groupInvites", "handle", "id", "top"]);
    expect(await rpc("anon", "get_profile_preview", ["ninguem"])).toBeNull();
  });

  it("não lê nenhuma tabela", async () => {
    for (const t of ["profiles", "profile_details", "groups", "group_members", "user_ranking_entries", "sync_state", "weeks"]) {
      await expect(db.as("anon", `select * from public.${t}`)).rejects.toThrow(/permission denied/);
    }
  });

  it("não chama as funções de quem está logado", async () => {
    await expect(rpc("anon", "preview_invite", [codigo])).rejects.toThrow(/permission denied/);
    await expect(rpc("anon", "join_group", [codigo])).rejects.toThrow(/permission denied/);
  });
});

describe("usuário de fora", () => {
  it("não lista as contas: só vê o próprio perfil", async () => {
    const rows = await db.as<{ id: string }>(duda, "select id from public.profiles");
    expect(rows.map((r) => r.id)).toEqual([duda.id]);
  });

  it("não vê perfil completo, rankings, Last.fm nem sincronização de ninguém", async () => {
    expect(await count(duda, "select * from public.profile_details where user_id = $1", [ana.id])).toBe(0);
    expect(await count(duda, "select * from public.user_ranking_entries where user_id = $1", [ana.id])).toBe(0);
    expect(await count(duda, "select * from public.lastfm_connections")).toBe(0);
    expect(await count(duda, "select * from public.sync_state")).toBe(0);
  });

  it("não vê o grupo, os membros nem o convite", async () => {
    expect(await count(duda, "select * from public.groups")).toBe(0);
    expect(await count(duda, "select * from public.group_members")).toBe(0);
    expect(await count(duda, "select * from public.group_invites")).toBe(0);
    expect(await rpc(duda, "group_access", ["univerzais"])).toBe("private");
    expect(await rpc(duda, "group_access", ["nao-existe"])).toBe("missing");
  });

  it("com o código, vê só a prévia (sem membros, sem chart, sem endereço)", async () => {
    const p = await rpc<Record<string, unknown>>(duda, "preview_invite", [codigo.toLowerCase()]);
    expect(p).toMatchObject({ name: "Univerzais", status: "started", memberCount: 2, block: null, slug: null });
    expect(await rpc(duda, "preview_invite", ["XXXX-0000"])).toBeNull();
  });
});

describe("amigo", () => {
  it("vê o perfil completo, os rankings, o Last.fm e o estado da sincronização", async () => {
    expect(await count(caio, "select * from public.profile_details where user_id = $1", [ana.id])).toBe(1);
    expect(await count(caio, "select * from public.user_ranking_entries where user_id = $1", [ana.id])).toBe(1);
    expect(await count(caio, "select * from public.lastfm_connections where user_id = $1", [ana.id])).toBe(1);
    expect(await count(caio, "select * from public.sync_state where user_id = $1", [ana.id])).toBe(1);
  });

  it("não vê o detalhe do erro, as preferências nem os grupos da pessoa", async () => {
    expect(await count(caio, "select * from public.sync_error_details")).toBe(0);
    expect(await count(caio, "select * from public.user_preferences where user_id = $1", [ana.id])).toBe(0);
    expect(await count(caio, "select * from public.groups")).toBe(0);
  });
});

describe("membro do grupo", () => {
  it("vê o grupo, os membros (inclusive quem saiu) e o perfil completo de quem está no grupo", async () => {
    expect(await count(beto, "select * from public.groups")).toBe(1);
    expect(await count(beto, "select * from public.group_members")).toBe(3);
    expect(await count(beto, "select * from public.user_ranking_entries where user_id = $1", [ana.id])).toBe(1);
    expect(await count(beto, "select * from public.sync_state where user_id = $1", [ana.id])).toBe(1);
    expect(await count(beto, "select * from public.sync_error_details")).toBe(0);
  });

  it("vê o convite só com as entradas abertas; o administrador sempre", async () => {
    expect(await count(beto, "select * from public.group_invites")).toBe(1);
    await rpc(ana, "set_entries_open", [grupo, false]);
    expect(await count(beto, "select * from public.group_invites")).toBe(0);
    expect(await count(ana, "select * from public.group_invites")).toBe(1);
  });

  it("não faz nada de administrador", async () => {
    await expect(rpc(beto, "start_group", [grupo])).rejects.toThrow("not-allowed");
    await expect(rpc(beto, "set_entries_open", [grupo, false])).rejects.toThrow("not-allowed");
    await expect(rpc(beto, "update_group_info", [grupo, "Outro nome", null])).rejects.toThrow("not-allowed");
    await expect(rpc(beto, "remove_member", [grupo, ana.id])).rejects.toThrow("not-allowed");
    await expect(rpc(beto, "transfer_admin", [grupo, beto.id])).rejects.toThrow("not-allowed");
    await expect(rpc(beto, "delete_group", [grupo, "Univerzais"])).rejects.toThrow("not-allowed");
  });

  it("não grava direto em nenhuma tabela", async () => {
    await expect(db.as(beto, "update public.groups set name = 'x'")).rejects.toThrow(/permission denied/);
    await expect(db.as(beto, "update public.group_members set role = 'admin'")).rejects.toThrow(/permission denied/);
    await expect(db.as(beto, "insert into public.user_weekly_rankings (user_id, week_id, category) values ($1, $2, 'track')", [beto.id, WEEK])).rejects.toThrow(/permission denied/);
    await expect(db.as(beto, "update public.profiles set display_name = 'x'")).rejects.toThrow(/permission denied/);
    await expect(db.as(beto, "delete from public.friendships")).rejects.toThrow(/permission denied/);
  });
});

describe("ex-membro", () => {
  it("perde o acesso ao grupo, mas continua aparecendo nas semanas antigas", async () => {
    expect(await count(eva, "select * from public.groups")).toBe(0);
    expect(await count(eva, "select * from public.group_members")).toBe(0);
    // Para quem ficou, o nome dela continua visível; os rankings, não.
    expect(await count(beto, "select * from public.profiles where id = $1", [eva.id])).toBe(1);
    expect(await count(beto, "select * from public.user_ranking_entries where user_id = $1", [eva.id])).toBe(0);
  });
});

describe("dono do perfil", () => {
  it("vê tudo o que é dele, inclusive o detalhe do erro e as preferências", async () => {
    expect(await count(ana, "select * from public.sync_error_details")).toBe(1);
    expect(await count(ana, "select * from public.user_preferences where user_id = $1", [ana.id])).toBe(1);
    expect(await count(ana, "select * from public.profile_details where user_id = $1", [ana.id])).toBe(1);
  });

  it("ninguém lê a chave da sessão do Last.fm pelo navegador, nem o dono", async () => {
    await expect(db.as(ana, "select * from private.lastfm_sessions")).rejects.toThrow(/permission denied/);
  });

  it("edita o perfil com as regras do @", async () => {
    await rpc(ana, "update_profile", ["Ana Paula", "@Ana.Paula"]);
    const [p] = await db.admin<{ handle: string }>("select handle from public.profiles where id = $1", [ana.id]);
    expect(p.handle).toBe("ana.paula");
    await expect(rpc(beto, "update_profile", ["Beto", "ana.paula"])).rejects.toThrow("handle-taken");
    await expect(rpc(beto, "update_profile", ["Beto", "çé"])).rejects.toThrow("invalid-handle");
    await expect(rpc(beto, "update_profile", ["x".repeat(PROFILE_LIMITS.displayNameMax + 1), "beto"])).rejects.toThrow("invalid-display-name");
  });
});

describe("ciclo de vida do grupo", () => {
  it("nasce em rascunho, com o criador como administrador, numa sexta", async () => {
    // 2026-11-24 é terça: vai para a sexta seguinte. 2024 cai na mínima.
    const g1 = await rpc<{ id: string }>(duda, "create_group", ["Madrugada", null, "2026-11-24", 25]);
    const g2 = await rpc<{ id: string }>(duda, "create_group", ["Madrugada", null, "2024-06-01", 15]);
    const rows = await db.as<{ id: string; status: string; start_date: string; slug: string }>(
      duda, "select id, status, start_date::text, slug from public.groups order by created_at",
    );
    expect(rows.map((r) => [r.status, r.start_date, r.slug])).toEqual([
      ["draft", "2026-11-27", "madrugada"],
      ["draft", "2025-01-03", "madrugada-2"],
    ]);
    const roles = await db.as<{ role: string }>(duda, "select role from public.group_members where group_id in ($1, $2)", [g1.id, g2.id]);
    expect(roles.map((r) => r.role)).toEqual(["admin", "admin"]);
    await expect(rpc(duda, "create_group", ["Errado", null, "2026-11-27", 12])).rejects.toThrow();
  });

  it("quem entra depois do início conta a partir da próxima sexta", async () => {
    const r = await rpc<{ countsFromWeek: string }>(duda, "join_group", [codigo]);
    const [{ friday, dow }] = await db.admin<{ friday: string; dow: number }>(
      "select $1::date > (now() at time zone 'America/Sao_Paulo')::date as friday, extract(isodow from $1::date)::int as dow",
      [r.countsFromWeek],
    );
    expect(friday).toBe(true);
    expect(dow).toBe(5);
  });

  it("no rascunho, quem entra conta desde a data inicial", async () => {
    const g = await rpc<{ id: string }>(duda, "create_group", ["Rascunho", null, "2026-10-16", 25]);
    const [{ code }] = await db.as<{ code: string }>(duda, "select code from public.group_invites where group_id = $1", [g.id]);
    const r = await rpc<{ countsFromWeek: string | null }>(beto, "join_group", [code]);
    expect(r.countsFromWeek).toBeNull();
  });

  it("bloqueia a entrada: já membro, entradas fechadas, lotado e limite de grupos", async () => {
    await expect(rpc(beto, "join_group", [codigo])).rejects.toThrow("already-member");
    await rpc(ana, "set_entries_open", [grupo, false]);
    await expect(rpc(duda, "join_group", [codigo])).rejects.toThrow("entries-closed");
    expect((await rpc<{ block: string }>(duda, "preview_invite", [codigo])).block).toBe("entries-closed");
    await expect(rpc(duda, "join_group", ["NADA-0000"])).rejects.toThrow("invalid-invite");
  });

  it(`no máximo ${LIMITS.maxMembersPerGroup} membros por grupo`, async () => {
    for (let i = 0; i < LIMITS.maxMembersPerGroup - 2; i++) {
      await rpc({ id: await db.signUp(`extra${i}@univer25.test`) }, "join_group", [codigo]);
    }
    await expect(rpc(duda, "join_group", [codigo])).rejects.toThrow("group-full");
  });

  it(`no máximo ${LIMITS.maxGroupsPerUser} grupos por pessoa (criados ou de que participa)`, async () => {
    await rpc(duda, "join_group", [codigo]);
    for (let i = 1; i < LIMITS.maxGroupsPerUser; i++) await rpc(duda, "create_group", [`Grupo ${i}`, null, "2026-11-27", 10]);
    await expect(rpc(duda, "create_group", ["Um a mais", null, "2026-11-27", 10])).rejects.toThrow("group-limit");
    const g = await rpc<{ id: string }>(caio, "create_group", ["Do Caio", null, "2026-11-27", 10]);
    const [{ code }] = await db.as<{ code: string }>(caio, "select code from public.group_invites where group_id = $1", [g.id]);
    await expect(rpc(duda, "join_group", [code])).rejects.toThrow("group-limit");
  });

  it("só inicia uma vez, e as semanas congeladas não mudam", async () => {
    await expect(rpc(ana, "start_group", [grupo])).rejects.toThrow("not-allowed");
    // Rascunho com uma semana fechada no chart: ao iniciar, congela.
    const g = await rpc<{ id: string }>(duda, "create_group", ["Congela", null, "2026-11-13", 10]);
    await db.admin("insert into public.group_week_charts (group_id, week_id, category) values ($1, $2, 'artist')", [g.id, WEEK]);
    await db.admin("update public.group_week_charts set stats = '{\"debuts\": 1}' where group_id = $1", [g.id]);
    await rpc(duda, "start_group", [g.id]);
    await expect(db.admin("update public.group_week_charts set stats = '{}' where group_id = $1", [g.id])).rejects.toThrow("frozen-week");
    await expect(db.admin("delete from public.group_week_charts where group_id = $1", [g.id])).rejects.toThrow("frozen-week");
    // Excluir o grupo apaga as semanas junto.
    await rpc(duda, "delete_group", [g.id, "Congela"]);
    expect(await db.admin("select * from public.group_week_charts where group_id = $1", [g.id])).toEqual([]);
  });

  it("o administrador só sai depois de passar a administração; sempre há um só", async () => {
    await expect(rpc(ana, "leave_group", [grupo])).rejects.toThrow("admin-must-transfer");
    await expect(rpc(ana, "transfer_admin", [grupo, duda.id])).rejects.toThrow("invalid");
    await rpc(ana, "transfer_admin", [grupo, beto.id]);
    await rpc(ana, "leave_group", [grupo]);
    const admins = await db.admin("select * from public.group_members where group_id = $1 and role = 'admin' and left_at is null", [grupo]);
    expect(admins).toHaveLength(1);
    expect(await count(ana, "select * from public.groups")).toBe(0);
  });

  it("removido perde o acesso e pode voltar com um convite", async () => {
    await rpc(ana, "remove_member", [grupo, beto.id]);
    expect(await count(beto, "select * from public.groups")).toBe(0);
    await rpc(beto, "join_group", [codigo]);
    expect(await count(beto, "select * from public.groups")).toBe(1);
  });

  it("excluir pede o nome exato do grupo", async () => {
    await expect(rpc(ana, "delete_group", [grupo, "univerzais"])).rejects.toThrow("name-mismatch");
    await rpc(ana, "delete_group", [grupo, "Univerzais"]);
    expect(await db.admin("select * from public.groups")).toEqual([]);
  });

  it("o grupo principal só pode ser um grupo da pessoa", async () => {
    await expect(rpc(duda, "set_primary_group", [grupo])).rejects.toThrow("not-member");
    await rpc(beto, "set_primary_group", [grupo]);
  });
});

describe("amizade", () => {
  it("pedido + aceite: só quem recebeu aceita; pedido de volta vira amizade", async () => {
    await rpc(duda, "send_friend_request", [beto.id]);
    const [f] = await db.as<{ id: string; status: string }>(duda, "select id, status from public.friendships");
    expect(f.status).toBe("pending");
    expect(await count(caio, "select * from public.friendships where id = $1", [f.id])).toBe(0);
    await expect(rpc(duda, "accept_friend_request", [f.id])).rejects.toThrow("invalid");
    await rpc(beto, "send_friend_request", [duda.id]);
    const [g] = await db.as<{ status: string }>(beto, "select status from public.friendships where id = $1", [f.id]);
    expect(g.status).toBe("accepted");
    // Agora são amigos: veem o perfil completo um do outro.
    expect(await count(duda, "select * from public.profile_details where user_id = $1", [beto.id])).toBe(1);
  });

  it("quem tem um pedido pendente vê o nome, mas não o perfil completo", async () => {
    await rpc(duda, "send_friend_request", [beto.id]);
    expect(await count(beto, "select * from public.profiles where id = $1", [duda.id])).toBe(1);
    expect(await count(beto, "select * from public.profile_details where user_id = $1", [duda.id])).toBe(0);
  });

  it("recusar ou cancelar apaga o pedido", async () => {
    await rpc(duda, "send_friend_request", [beto.id]);
    const [f] = await db.as<{ id: string }>(duda, "select id from public.friendships");
    await expect(rpc(caio, "remove_friend_request", [f.id])).rejects.toThrow("invalid");
    await rpc(beto, "remove_friend_request", [f.id]);
    expect(await count(duda, "select * from public.friendships")).toBe(0);
  });
});

describe("apagar a conta", () => {
  it("quem administra grupo com outros membros precisa passar a administração antes", async () => {
    await expect(rpc(ana, "delete_account", ["EXCLUIR"])).rejects.toThrow("admin-must-transfer");
    await expect(db.deleteAuthUser(ana.id)).rejects.toThrow("admin-must-transfer");
  });

  it("vira 'Usuário removido', some dos grupos e os dados pessoais vão embora", async () => {
    await expect(rpc(beto, "delete_account", ["sim"])).rejects.toThrow("confirmation");
    await seedRanking(beto.id);
    const solo = await rpc<{ id: string }>(beto, "create_group", ["Só eu", null, "2026-11-27", 10]);
    await rpc(beto, "delete_account", ["excluir"]);
    await db.deleteAuthUser(beto.id);

    const [p] = await db.as<{ display_name: string; handle: string | null }>(ana, "select display_name, handle from public.profiles where id = $1", [beto.id]);
    expect(p).toEqual({ display_name: "Usuário removido", handle: null });
    expect(await db.admin("select * from public.user_ranking_entries where user_id = $1", [beto.id])).toEqual([]);
    expect(await db.admin("select * from public.groups where id = $1", [solo.id])).toEqual([]);
    const [m] = await db.admin<{ left_reason: string }>("select left_reason from public.group_members where user_id = $1 and group_id = $2", [beto.id, grupo]);
    expect(m.left_reason).toBe("account-deleted");
    expect(await rpc("anon", "get_profile_preview", ["beto"])).toBeNull();
    await expect(rpc(beto, "create_group", ["Fantasma", null, "2026-11-27", 10])).rejects.toThrow("not-authenticated");
  });
});
