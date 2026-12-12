import type { ShareImageData } from "@/domain/share-image";

/**
 * Capas e fotos guardadas na memória do servidor (12/12/2026): trocar de modelo, formato ou cor
 * gera outra imagem com as mesmas capas, e baixá-las de novo era a parte mais lenta.
 * Só JPEG, PNG e WebP de até 2 MB; o que falhar vira o degradê de "sem capa".
 */
const IMAGES = new Map<string, Promise<string | null>>();
const MAX_IMAGES = 400;
const MAX_BYTES = 2_000_000;

function inlineImage(url: string): Promise<string | null> {
  let p = IMAGES.get(url);
  if (!p) {
    p = fetch(url, { signal: AbortSignal.timeout(4000) })
      .then(async (res) => {
        const type = res.headers.get("content-type")?.split(";")[0] ?? "";
        if (!res.ok || !/^image\/(jpeg|png|webp)$/.test(type)) return null;
        const buf = await res.arrayBuffer();
        return buf.byteLength > MAX_BYTES ? null : `data:${type};base64,${Buffer.from(buf).toString("base64")}`;
      })
      .catch(() => null);
    if (IMAGES.size >= MAX_IMAGES) IMAGES.delete(IMAGES.keys().next().value as string);
    IMAGES.set(url, p);
    // Falhou: não guarda, para tentar de novo na próxima.
    p.then((v) => v === null && IMAGES.get(url) === p && IMAGES.delete(url));
  }
  return p;
}

/** Troca os endereços das capas e fotos pelas imagens já baixadas (todas ao mesmo tempo). */
export async function withInlineImages(d: ShareImageData): Promise<ShareImageData> {
  const swap = async <T extends object, K extends keyof T>(x: T, k: K): Promise<T> => {
    const url = x[k];
    return typeof url === "string" ? { ...x, [k]: await inlineImage(url) } : x;
  };
  const [artist, track, album, people, self] = await Promise.all([
    Promise.all(d.rows.artist.map((r) => swap(r, "imageUrl"))),
    Promise.all(d.rows.track.map((r) => swap(r, "imageUrl"))),
    Promise.all(d.rows.album.map((r) => swap(r, "imageUrl"))),
    Promise.all((d.people ?? []).map((p) => swap(p, "avatarUrl"))),
    swap(d, "avatarUrl"),
  ]);
  return { ...self, people: d.people ? people : undefined, rows: { artist, track, album } };
}
