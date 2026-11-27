/**
 * Último passo de "Apagar perfil": apaga o login (auth.users), o que só o
 * servidor pode fazer (chave de serviço). Antes, a própria pessoa já chamou
 * delete_account no banco, que tirou os dados pessoais e deixou o perfil como
 * "Usuário removido". Esta rota só apaga quem já passou por isso.
 */
import { createClient } from "@supabase/supabase-js";

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return Response.json({ error: "not-configured" }, { status: 503 });

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!token) return Response.json({ error: "not-authenticated" }, { status: 401 });

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  // Quem é a pessoa: pelo token da sessão dela, nunca por um id enviado.
  const { data: who, error: whoError } = await admin.auth.getUser(token);
  if (whoError || !who.user) return Response.json({ error: "not-authenticated" }, { status: 401 });

  const { data: profile } = await admin.from("profiles").select("removed_at").eq("id", who.user.id).maybeSingle();
  if (!profile?.removed_at) return Response.json({ error: "not-removed" }, { status: 409 });

  const { error } = await admin.auth.admin.deleteUser(who.user.id);
  if (error) return Response.json({ error: "failed" }, { status: 500 });
  return Response.json({ ok: true });
}
