/**
 * Fase 3, lote A (regras › Social da Fase 3 › Notificações e Privacidade do perfil):
 * convite para grupo pela plataforma (fatia 3) e os 4 interruptores de privacidade (fatia 4).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { GROUP_INVITATIONS, LIMITS } from "@/domain/constants";
import { DELETE_ACCOUNT_WORD } from "@/services/profile";
import { createTestDb, type TestDb } from "./banco";

let db: TestDb;
let ana: { id: string }; // administradora do grupo
let beto: { id: string }; // membro do grupo
let caio: { id: string }; // de fora
let duda: { id: string }; // de fora
let grupo: string;
let codigo: string;

interface Invitation {
  id: string;
  expiresAt: string;
  block: string | null;
}
interface Listed {
  kind: string;
  actor: { id: string } | null;
  group: { slug: string } | null;
  invitation: Invitation | null;
}
interface Preview {
  id: string;
  friendRequests: string;
  groupInvites: string;
  top: { week: string; items: { category: string; name: string; plays: number }[] } | null;
}

async function rpc<T = unknown>(who: { id: string } | "anon", fn: string, args: unknown[] = []): Promise<T> {
  const params = args.map((_, i) => `$${i + 1}`).join(", ");
  const rows = await db.as<{ r: T }>(who, `select public.${fn}(${params}) as r`, args);
  return rows[0].r;
}
const handleOf = async (u: { id: string }) => (await db.admin<{ handle: string }>("select handle from public.profiles where id = $1", [u.id]))[0].handle;
const notifications = (who: { id: string }) => rpc<Listed[]>(who, "list_notifications");
const invitationOf = async (who: { id: string }) => (await notifications(who)).find((n) => n.kind === "group-invite")?.invitation ?? null;
const isMember = async (u: { id: string }) =>
  (await db.admin("select 1 from public.group_members where group_id = $1 and user_id = $2 and left_at is null", [grupo, u.id])).length === 1;
const privacy = (who: { id: string }, showTop: boolean, friendRequests: string, inSuggestions: boolean, groupInvites: string) =>
  rpc(who, "update_privacy", [showTop, friendRequests, inSuggestions, groupInvites]);

async function befriend(a: { id: string }, b: { id: string }) {
  await rpc(a, "send_friend_request", [b.id]);
  await rpc(b, "send_friend_request", [a.id]);
}

beforeEach(async () => {
  db = await createTestDb();
  ana = { id: await db.signUp("ana@univer25.test") };
  beto = { id: await db.signUp("beto@univer25.test") };
  caio = { id: await db.signUp("caio@univer25.test") };
  duda = { id: await db.signUp("duda@univer25.test") };
  grupo = (await rpc<{ id: string }>(ana, "create_group", ["Univerzais", null, "2026-10-16", 10])).id;
  [{ code: codigo }] = await db.admin<{ code: string }>("select code from public.group_invites where group_id = $1", [grupo]);
  await rpc(beto, "join_group", [codigo]);
});

describe("convite pela plataforma", () => {
  it("qualquer membro convida pelo @; quem recebe vê o aviso e entra pela notificação", async () => {
    const r = await rpc<{ handle: string }>(beto, "invite_to_group", [grupo, `@${await handleOf(caio)}`]);
    expect(r.handle).toBe(await handleOf(caio));
    const [aviso] = await notifications(caio);
    expect(aviso).toMatchObject({ kind: "group-invite", actor: { id: beto.id }, group: { slug: expect.any(String) } });
    expect(aviso.invitation?.block).toBeNull();
    const days = (new Date(aviso.invitation!.expiresAt).getTime() - Date.now()) / 86_400_000;
    expect(Math.round(days)).toBe(GROUP_INVITATIONS.validDays);

    const entrada = await rpc<{ slug: string }>(caio, "accept_group_invitation", [aviso.invitation!.id]);
    expect(entrada.slug).toBe(aviso.group!.slug);
    expect(await isMember(caio)).toBe(true);
    // Aceitar apaga o convite e o aviso.
    expect(await notifications(caio)).toEqual([]);
  });

  it("recusar apaga o convite; só quem recebeu responde", async () => {
    await rpc(beto, "invite_to_group", [grupo, await handleOf(caio)]);
    const inv = (await invitationOf(caio))!;
    await expect(rpc(duda, "accept_group_invitation", [inv.id])).rejects.toThrow("invalid");
    await expect(rpc(beto, "decline_group_invitation", [inv.id])).rejects.toThrow("invalid");
    await rpc(caio, "decline_group_invitation", [inv.id]);
    expect(await notifications(caio)).toEqual([]);
    expect(await isMember(caio)).toBe(false);
    // Depois de recusado, pode ser convidado de novo.
    await rpc(beto, "invite_to_group", [grupo, await handleOf(caio)]);
  });

  it("só membro ativo convida, com as entradas abertas e o grupo sem lotar", async () => {
    await expect(rpc(caio, "invite_to_group", [grupo, await handleOf(duda)])).rejects.toThrow("not-allowed");
    await rpc(ana, "set_entries_open", [grupo, false]);
    await expect(rpc(beto, "invite_to_group", [grupo, await handleOf(caio)])).rejects.toThrow("entries-closed");
    await expect(rpc(ana, "invite_to_group", [grupo, await handleOf(caio)])).rejects.toThrow("entries-closed");
    await rpc(ana, "set_entries_open", [grupo, true]);
    for (let i = 2; i < LIMITS.maxMembersPerGroup; i++) {
      await rpc({ id: await db.signUp(`extra${i}@univer25.test`) }, "join_group", [codigo]);
    }
    await expect(rpc(beto, "invite_to_group", [grupo, await handleOf(caio)])).rejects.toThrow("group-full");
  });

  it("recusa @ inexistente, a si mesmo, quem já é membro e convite repetido", async () => {
    await expect(rpc(beto, "invite_to_group", [grupo, "ninguem_aqui"])).rejects.toThrow("not-found");
    await expect(rpc(beto, "invite_to_group", [grupo, await handleOf(beto)])).rejects.toThrow("self");
    await expect(rpc(beto, "invite_to_group", [grupo, await handleOf(ana)])).rejects.toThrow("already-member");
    await rpc(beto, "invite_to_group", [grupo, await handleOf(caio)]);
    await expect(rpc(ana, "invite_to_group", [grupo, await handleOf(caio)])).rejects.toThrow("already-invited");
  });

  it("convite vencido não entra e pode ser trocado por um novo", async () => {
    await rpc(beto, "invite_to_group", [grupo, await handleOf(caio)]);
    await db.admin("update public.group_invitations set expires_at = now() - interval '1 minute'");
    const vencido = (await invitationOf(caio))!;
    expect(vencido.block).toBe("expired");
    await expect(rpc(caio, "accept_group_invitation", [vencido.id])).rejects.toThrow("expired");
    await rpc(ana, "invite_to_group", [grupo, await handleOf(caio)]);
    const novo = (await invitationOf(caio))!;
    expect(novo.id).not.toBe(vencido.id);
    expect(novo.block).toBeNull();
    expect((await notifications(caio)).filter((n) => n.kind === "group-invite")).toHaveLength(1);
  });

  it("os limites valem na hora de aceitar: entradas fechadas, lotado e 5 grupos", async () => {
    await rpc(beto, "invite_to_group", [grupo, await handleOf(caio)]);
    const inv = (await invitationOf(caio))!;
    await rpc(ana, "set_entries_open", [grupo, false]);
    expect((await invitationOf(caio))!.block).toBe("entries-closed");
    await expect(rpc(caio, "accept_group_invitation", [inv.id])).rejects.toThrow("entries-closed");
    await rpc(ana, "set_entries_open", [grupo, true]);

    for (let i = 1; i <= LIMITS.maxGroupsPerUser; i++) await rpc(caio, "create_group", [`Do Caio ${i}`, null, "2026-11-27", 10]);
    expect((await invitationOf(caio))!.block).toBe("group-limit");
    await expect(rpc(caio, "accept_group_invitation", [inv.id])).rejects.toThrow("group-limit");
  });

  it("bloqueio: convite recusado como @ inexistente e convites entre os dois apagados", async () => {
    await rpc(beto, "invite_to_group", [grupo, await handleOf(caio)]);
    await rpc(caio, "block_user", [beto.id]);
    expect(await notifications(caio)).toEqual([]);
    expect((await db.admin("select * from public.group_invitations")).length).toBe(0);
    await expect(rpc(beto, "invite_to_group", [grupo, await handleOf(caio)])).rejects.toThrow("not-found");
    // Outro membro ainda convida.
    await rpc(ana, "invite_to_group", [grupo, await handleOf(caio)]);
  });

  it("ninguém lê nem grava convites direto na tabela; visitante não convida", async () => {
    await rpc(beto, "invite_to_group", [grupo, await handleOf(caio)]);
    await expect(db.as(caio, "select * from public.group_invitations")).rejects.toThrow(/permission denied/);
    await expect(
      db.as(caio, "insert into public.group_invitations (group_id, inviter_id, invitee_id, expires_at) values ($1, $2, $3, now())", [grupo, beto.id, caio.id]),
    ).rejects.toThrow(/permission denied/);
    await expect(rpc("anon", "invite_to_group", [grupo, "caio"])).rejects.toThrow(/permission denied/);
  });

  it("conta apagada leva os convites feitos e recebidos", async () => {
    await rpc(beto, "invite_to_group", [grupo, await handleOf(caio)]);
    await rpc(caio, "delete_account", [DELETE_ACCOUNT_WORD]);
    expect((await db.admin("select * from public.group_invitations")).length).toBe(0);
  });
});

describe("privacidade do perfil", () => {
  it("padrão: sem linha, convites e pedidos de todos, sem Top 1 na prévia", async () => {
    const p = await rpc<Preview>("anon", "get_profile_preview", [await handleOf(caio)]);
    expect(p).toMatchObject({ friendRequests: "everyone", groupInvites: "everyone", top: null });
  });

  it("só o dono e quem vê o perfil completo leem as opções; ninguém grava direto", async () => {
    await privacy(beto, true, "shared-groups", false, "friends");
    expect((await db.as(beto, "select * from public.privacy_settings")).length).toBe(1);
    expect((await db.as(ana, "select * from public.privacy_settings where user_id = $1", [beto.id])).length).toBe(1);
    expect((await db.as(caio, "select * from public.privacy_settings where user_id = $1", [beto.id])).length).toBe(0);
    await expect(db.as("anon", "select * from public.privacy_settings")).rejects.toThrow(/permission denied/);
    await expect(db.as(beto, "update public.privacy_settings set in_suggestions = true")).rejects.toThrow(/permission denied/);
    await expect(privacy(beto, true, "ninguem", true, "everyone")).rejects.toThrow("invalid");
  });

  it("Top 1 na prévia: só com o interruptor, só o #1 da última semana fechada, sem bloqueio", async () => {
    const [{ id: item }] = await db.admin<{ id: string }>("insert into public.items (category, name, normalized_name) values ('artist', 'IZA', 'iza') returning id");
    const [{ id: outro }] = await db.admin<{ id: string }>("insert into public.items (category, name, normalized_name) values ('artist', 'Duda Beat', 'duda beat') returning id");
    for (const w of ["2026-11-13", "2026-11-20"]) {
      await db.admin(
        "insert into public.weeks (id, start_at, end_at, status) values ($1, $1::date + time '03:00', $1::date + 7 + time '03:00', 'closed')",
        [w],
      );
      await db.admin("insert into public.user_weekly_rankings (user_id, week_id, category) values ($1, $2, 'artist')", [caio.id, w]);
    }
    await db.admin("insert into public.user_ranking_entries (user_id, week_id, category, item_id, position, plays) values ($1, '2026-11-13', 'artist', $2, 1, 99)", [caio.id, outro]);
    await db.admin("insert into public.user_ranking_entries (user_id, week_id, category, item_id, position, plays) values ($1, '2026-11-20', 'artist', $2, 1, 42), ($1, '2026-11-20', 'artist', $3, 2, 10)", [caio.id, item, outro]);

    const h = await handleOf(caio);
    expect((await rpc<Preview>("anon", "get_profile_preview", [h])).top).toBeNull();
    await privacy(caio, true, "everyone", true, "everyone");
    const p = await rpc<Preview>("anon", "get_profile_preview", [h]);
    expect(p.top).toEqual({ week: "2026-11-20", items: [{ category: "artist", name: "IZA", artistName: null, imageUrl: null, plays: 42 }] });
    // Ainda sem ler os rankings direto.
    await expect(db.as("anon", "select * from public.user_ranking_entries")).rejects.toThrow(/permission denied/);
    expect((await db.as(duda, "select * from public.user_ranking_entries where user_id = $1", [caio.id])).length).toBe(0);
    // Com bloqueio, nada do top.
    await rpc(caio, "block_user", [duda.id]);
    expect((await rpc<Preview>(duda, "get_profile_preview", [h])).top).toBeNull();
    // Última semana fechada sem dados da pessoa: sem top (não volta para semanas antigas).
    await db.admin("insert into public.weeks (id, start_at, end_at, status) values ('2026-11-27', '2026-11-27 03:00', '2026-12-04 03:00', 'closed')");
    expect((await rpc<Preview>("anon", "get_profile_preview", [h])).top).toBeNull();
  });

  it("pedido de amizade só de quem divide um grupo, quando escolhido", async () => {
    await privacy(beto, false, "shared-groups", true, "everyone");
    expect((await rpc<Preview>(caio, "get_profile_preview", [await handleOf(beto)])).friendRequests).toBe("shared-groups");
    await expect(rpc(caio, "send_friend_request", [beto.id])).rejects.toThrow("privacy");
    // Quem divide o grupo pede normalmente.
    await rpc(ana, "send_friend_request", [beto.id]);
    // E quem tem essa opção ainda pode pedir e ter o pedido aceito por quem é de fora.
    await rpc(beto, "send_friend_request", [caio.id]);
    await rpc(caio, "send_friend_request", [beto.id]);
    expect((await db.admin("select * from public.friendships where status = 'accepted'")).length).toBe(1);
  });

  it("convite para grupo só de amigos, quando escolhido", async () => {
    await privacy(caio, false, "everyone", true, "friends");
    await expect(rpc(beto, "invite_to_group", [grupo, await handleOf(caio)])).rejects.toThrow("privacy");
    await befriend(beto, caio);
    await rpc(beto, "invite_to_group", [grupo, await handleOf(caio)]);
  });

  it("aparecer nas sugestões: quem divide grupo lê a opção para filtrar", async () => {
    await privacy(beto, false, "everyone", false, "everyone");
    const [row] = await db.as<{ in_suggestions: boolean }>(ana, "select in_suggestions from public.privacy_settings where user_id = $1", [beto.id]);
    expect(row.in_suggestions).toBe(false);
  });

  it("os limites do banco são os mesmos do app", async () => {
    const r = await rpc<Record<string, unknown>>("anon", "app_limits");
    expect(r.groupInvitationDays).toBe(GROUP_INVITATIONS.validDays);
  });
});
