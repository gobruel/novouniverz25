/**
 * Foto de perfil enviada pela pessoa (02/12/2026): recorta o centro em quadrado,
 * reduz para 512 px no próprio navegador e envia ao bucket "avatares"
 * (pasta da conta). Depois grava no perfil e apaga a foto anterior.
 */
import { refreshRemote } from "@/data/remote-store";
import { supabase } from "@/lib/supabase";

export const AVATAR_UPLOAD = {
  /** Lado da imagem enviada. */
  size: 512,
  /** Arquivo original aceito (antes de reduzir). */
  maxInputBytes: 15 * 1024 * 1024,
  accept: "image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif",
} as const;

export type AvatarUploadResult = { ok: true } | { ok: false; message: string };

async function loadBitmap(file: File): Promise<ImageBitmap | null> {
  try {
    return await createImageBitmap(file);
  } catch {
    return null;
  }
}

/** Quadrado central, 512 px, WebP (ou JPEG se o navegador não fizer WebP). */
async function squareBlob(bitmap: ImageBitmap): Promise<Blob | null> {
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = AVATAR_UPLOAD.size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, AVATAR_UPLOAD.size, AVATAR_UPLOAD.size);
  const as = (type: string) => new Promise<Blob | null>((res) => canvas.toBlob(res, type, 0.85));
  const webp = await as("image/webp");
  return webp && webp.type === "image/webp" ? webp : as("image/jpeg");
}

export async function uploadAvatar(file: File): Promise<AvatarUploadResult> {
  if (!file.type.startsWith("image/")) return { ok: false, message: "Escolha um arquivo de imagem (JPG, PNG ou WebP)." };
  if (file.size > AVATAR_UPLOAD.maxInputBytes) return { ok: false, message: "Imagem grande demais. Use uma de até 15 MB." };

  const bitmap = await loadBitmap(file);
  if (!bitmap) return { ok: false, message: "Não deu para abrir essa imagem. Tente uma JPG ou PNG." };
  const blob = await squareBlob(bitmap);
  bitmap.close();
  if (!blob) return { ok: false, message: "Não deu para preparar a imagem. Tente outra." };

  const db = supabase();
  const { data: session } = await db.auth.getSession();
  const userId = session.session?.user.id;
  if (!userId) return { ok: false, message: "Sua sessão terminou. Entre de novo para continuar." };

  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/foto-${Date.now()}.${ext}`;
  const bucket = db.storage.from("avatares");
  const up = await bucket.upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false });
  if (up.error) return { ok: false, message: "Não conseguimos enviar a foto. Tente de novo." };

  const url = bucket.getPublicUrl(path).data.publicUrl;
  const { error } = await db.rpc("set_uploaded_avatar", { p_url: url });
  if (error) {
    await bucket.remove([path]);
    return { ok: false, message: "Não conseguimos salvar a foto no perfil. Tente de novo." };
  }

  // Apaga as fotos antigas (falha aqui não desfaz a troca).
  const { data: files } = await bucket.list(userId);
  const old = (files ?? []).map((f) => `${userId}/${f.name}`).filter((p) => p !== path);
  if (old.length) await bucket.remove(old);

  await refreshRemote().catch(() => undefined);
  return { ok: true };
}

/** Remove a foto (enviada ou do Last.fm); o avatar volta para a inicial. */
export async function removeAvatar(): Promise<AvatarUploadResult> {
  const { data } = await supabase().auth.getSession();
  const res = await fetch("/api/conta/foto", {
    method: "DELETE",
    headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` },
  }).catch(() => null);
  if (!res?.ok) return { ok: false, message: "Não conseguimos remover a foto. Tente de novo." };
  await refreshRemote().catch(() => undefined);
  return { ok: true };
}
