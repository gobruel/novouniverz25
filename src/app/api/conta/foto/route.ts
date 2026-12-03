/**
 * Remover a foto de perfil (lixeira em Configuração › Informações): apaga as
 * fotos enviadas (bucket "avatares", pasta da pessoa) e limpa a foto do perfil,
 * inclusive a copiada do Last.fm. O avatar volta para a inicial com cor.
 */
import { supabaseAdmin, userIdFromRequest } from "@/server/supabase-admin";

export async function DELETE(request: Request) {
  const admin = supabaseAdmin();
  if (!admin) return Response.json({ error: "not-configured" }, { status: 503 });

  // Quem é a pessoa: pelo token da sessão dela, nunca por um id enviado.
  const userId = await userIdFromRequest(admin, request);
  if (!userId) return Response.json({ error: "not-authenticated" }, { status: 401 });

  const { data: files } = await admin.storage.from("avatares").list(userId);
  if (files?.length) await admin.storage.from("avatares").remove(files.map((f) => `${userId}/${f.name}`));

  const { error } = await admin.from("profiles").update({ avatar_url: null }).eq("id", userId);
  if (error) return Response.json({ error: "failed" }, { status: 500 });
  return Response.json({ ok: true });
}
