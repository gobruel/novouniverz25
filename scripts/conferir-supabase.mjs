/**
 * Conferência rápida no projeto de teste do Supabase (npm run db:conferir).
 * Cria três contas temporárias, confere algumas regras de acesso pelo caminho
 * real (Auth + API) e apaga tudo no final. Os testes completos de permissão
 * ficam em supabase/tests/ (npm test), no PGlite.
 */
import { randomUUID } from "node:crypto";
import { admin, signedIn, visitor } from "./ambiente-de-teste.mjs";

const tag = randomUUID().slice(0, 8);
const password = `conferencia-${randomUUID()}`;
const emails = ["ana", "beto", "duda"].map((n) => `conferencia-${n}-${tag}@univer25.test`);
const created = [];
let failures = 0;

function check(label, ok, detail = "") {
  console.log(`${ok ? "ok  " : "FALHOU"}  ${label}${!ok && detail ? ` (${detail})` : ""}`);
  if (!ok) failures++;
}

try {
  for (const email of emails) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { age_confirmed: true },
    });
    if (error) throw new Error(`criar ${email}: ${error.message}`);
    created.push(data.user.id);
  }
  const [ana, beto, duda] = await Promise.all(emails.map((e) => signedIn(e, password)));

  const { error: noAge } = await admin.auth.admin.createUser({ email: `conferencia-idade-${tag}@univer25.test`, password, email_confirm: true });
  check("conta sem a confirmação de idade não é criada", Boolean(noAge));

  const { data: profiles } = await ana.from("profiles").select("id, handle");
  check("o perfil nasce no cadastro e ninguém lista as contas", profiles?.length === 1 && profiles[0].id === created[0], JSON.stringify(profiles));

  const { data: group, error: gErr } = await ana.rpc("create_group", {
    p_name: `Conferência ${tag}`, p_tagline: null, p_start_date: "2026-11-24", p_chart_size: 10,
  });
  check("criar grupo", !gErr && group?.id, gErr?.message);
  const { data: invite } = await ana.from("group_invites").select("code").single();

  const { data: hidden } = await beto.from("groups").select("id");
  check("quem é de fora não vê o grupo", hidden?.length === 0);
  const { data: preview } = await beto.rpc("preview_invite", { p_code: invite.code });
  check("com o código, vê a prévia sem o endereço", preview?.memberCount === 1 && preview?.slug === null, JSON.stringify(preview));

  const { error: joinErr } = await beto.rpc("join_group", { p_code: invite.code });
  check("entrar com o código", !joinErr, joinErr?.message);
  const { data: visible } = await beto.from("groups").select("id, start_date");
  check("membro vê o grupo, com a data ajustada para a sexta", visible?.[0]?.start_date === "2026-11-27", JSON.stringify(visible));

  const { error: notAdmin } = await beto.rpc("start_group", { p_group: group.id });
  check("membro comum não inicia o grupo", notAdmin?.message === "not-allowed", notAdmin?.message);

  const { error: direct } = await beto.from("groups").update({ name: "x" }).eq("id", group.id);
  check("ninguém grava direto na tabela", Boolean(direct), "a gravação passou");

  const { data: dudaSees } = await duda.from("group_members").select("user_id");
  check("usuária de fora não vê os membros", dudaSees?.length === 0);

  const { data: anonPreview } = await visitor().rpc("get_profile_preview", { p_handle: profiles[0].handle });
  check("visitante vê a prévia do perfil pelo @", anonPreview?.id === created[0], JSON.stringify(anonPreview));
  const { error: anonRead } = await visitor().from("profiles").select("id");
  check("visitante não lê as tabelas", Boolean(anonRead));
} catch (e) {
  failures++;
  console.error("ERRO:", e.message);
} finally {
  // Beto e Duda primeiro; a Ana, sozinha no grupo, leva o grupo junto.
  for (const id of created.slice(1).concat(created.slice(0, 1))) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) console.error(`não apagou a conta temporária ${id}: ${error.message}`);
  }
  await admin.from("profiles").delete().in("id", created);
}

console.log(failures === 0 ? "\nTudo certo no projeto de teste." : `\n${failures} conferência(s) falharam.`);
process.exit(failures === 0 ? 0 : 1);
