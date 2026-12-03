/**
 * Último passo de "Apagar perfil": apaga o login (auth.users), o que só o
 * servidor pode fazer (chave de serviço). Antes, a própria pessoa já chamou
 * delete_account no banco, que tirou os dados pessoais e deixou o perfil como
 * "Usuário removido". Esta rota só apaga quem já passou por isso.
 */
import { supabaseAdmin, userIdFromRequest } from "@/server/supabase-admin";

export async function POST(request: Request) {
  const admin = supabaseAdmin();
  if (!admin) return Response.json({ error: "not-configured" }, { status: 503 });

  // Quem é a pessoa: pelo token da sessão dela, nunca por um id enviado.
  const userId = await userIdFromRequest(admin, request);
  if (!userId) return Response.json({ error: "not-authenticated" }, { status: 401 });

  const { data: profile } = await admin.from("profiles").select("removed_at").eq("id", userId).maybeSingle();
  if (!profile?.removed_at) return Response.json({ error: "not-removed" }, { status: 409 });

  // Fotos enviadas (bucket "avatares", pasta da pessoa): saem junto. Falha aqui não impede apagar a conta.
  const { data: files } = await admin.storage.from("avatares").list(userId);
  if (files?.length) await admin.storage.from("avatares").remove(files.map((f) => `${userId}/${f.name}`));

  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) return Response.json({ error: "failed" }, { status: 500 });
  return Response.json({ ok: true });
}
