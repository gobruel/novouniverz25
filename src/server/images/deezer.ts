/**
 * Foto de artista pela API pública do Deezer (regras › Imagens › Foto de artista).
 * Busca pelo nome; só aceita o mesmo nome normalizado e, entre homônimos, o
 * de mais fãs. Guarda só o endereço (não baixa a imagem). Sem resultado: null.
 */
import { nameKey } from "@/domain/item-identity";

const API = "https://api.deezer.com/search/artist";
/** O Deezer aceita 50 pedidos a cada 5 s; com folga. */
const MIN_INTERVAL_MS = 200;

interface DeezerArtist {
  name: string;
  nb_fan?: number;
  picture_xl?: string;
  picture_big?: string;
}

export interface DeezerOptions {
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

export type ArtistImageResult = { ok: true; url: string | null } | { ok: false };

/** Imagem padrão do Deezer (artista sem foto): o caminho vem vazio, ".../images/artist//...". */
const isPlaceholder = (url: string) => /\/images\/artist\/\//.test(url);

export class DeezerArtistImages {
  private last = 0;
  private readonly fetchImpl: typeof fetch;
  private readonly sleep: (ms: number) => Promise<void>;

  constructor(opts: DeezerOptions = {}) {
    this.fetchImpl = opts.fetch ?? fetch;
    this.sleep = opts.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  }

  /** ok: true com url null = procurou e não achou (não procurar de novo); ok: false = falhou (tentar outra vez). */
  async find(artistName: string): Promise<ArtistImageResult> {
    const wait = this.last + MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await this.sleep(wait);
    this.last = Date.now();
    try {
      const res = await this.fetchImpl(`${API}?limit=10&q=${encodeURIComponent(artistName)}`);
      if (!res.ok) return { ok: false };
      const body = (await res.json()) as { data?: DeezerArtist[]; error?: unknown };
      if (body.error) return { ok: false };
      const key = nameKey(artistName);
      const match = (body.data ?? [])
        .filter((a) => nameKey(a.name) === key)
        .sort((a, b) => (b.nb_fan ?? 0) - (a.nb_fan ?? 0))[0];
      // 500×500 basta para os cards e o chart (a de 1000×1000 pesa e demora).
      const url = match?.picture_big || match?.picture_xl || null;
      return { ok: true, url: url && !isPlaceholder(url) ? url : null };
    } catch {
      return { ok: false };
    }
  }
}
