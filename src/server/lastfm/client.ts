import "server-only";
/**
 * Cliente da API do Last.fm (só no servidor: usa a chave e o segredo).
 * - Ritmo constante (LASTFM_QUEUE.requestsPerSecond) para todas as chamadas deste processo.
 * - Erro 29 (limite): pausa todas as chamadas por 1, 2, 4, 8… min (volta ao começo depois de um sucesso).
 * - Erros separados em temporários (nova tentativa) e permanentes (a pessoa precisa corrigir).
 * Nunca lança por erro da API: devolve { ok: false, error }.
 *
 * Limitação conhecida: o ritmo vale por processo. Com várias instâncias do
 * servidor ao mesmo tempo, o ritmo precisa ser coordenado pela fila (parte 4).
 */
import { createHash } from "node:crypto";
import { LASTFM_QUEUE } from "@/domain/constants";

export const LASTFM_API_URL = "https://ws.audioscrobbler.com/2.0/";

export type LastfmFailureKind = "temporary" | "permanent";

export interface LastfmError {
  kind: LastfmFailureKind;
  /** Código do Last.fm ("17"), "http503", "rede" ou "resposta". */
  code: string;
  message: string;
  /** Erro 29: quando a fila pode voltar a chamar. */
  retryAfter?: Date;
}

export type LastfmResult<T> = { ok: true; data: T } | { ok: false; error: LastfmError };

/**
 * Códigos permanentes: a mesma chamada vai falhar de novo até alguém corrigir.
 * 4 autenticação falhou, 6 usuário/parâmetro inexistente, 9 sessão inválida
 * (autorização revogada), 14 token não autorizado, 15 token expirado, 17 perfil privado.
 */
const PERMANENT = new Set(["4", "6", "9", "14", "15", "17"]);
/** 10 chave inválida e 26 chave suspensa são problema nosso, não da pessoa: temporários (e avisam a equipe pelo código). */

export interface LastfmClientOptions {
  apiKey: string;
  sharedSecret: string;
  fetch?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  userAgent?: string;
}

export class LastfmClient {
  private readonly fetchImpl: typeof fetch;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;
  private nextSlot = 0;
  private pausedUntil = 0;
  private backoffStep = 0;
  /** Chamadas feitas (para relatórios e testes). */
  requests = 0;

  constructor(private readonly opts: LastfmClientOptions) {
    this.fetchImpl = opts.fetch ?? fetch;
    this.now = opts.now ?? Date.now;
    this.sleep = opts.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  }

  /** Enquanto o erro 29 manda esperar, nenhuma chamada sai. */
  get pausedUntilDate(): Date | null {
    return this.pausedUntil > this.now() ? new Date(this.pausedUntil) : null;
  }

  /** Assinatura (api_sig): parâmetros em ordem alfabética, sem format/callback, + segredo, em MD5. */
  sign(params: Record<string, string>): string {
    const base = Object.keys(params)
      .filter((k) => k !== "format" && k !== "callback")
      .sort()
      .map((k) => k + params[k])
      .join("");
    return createHash("md5").update(base + this.opts.sharedSecret, "utf8").digest("hex");
  }

  /** URL da página de autorização do Last.fm (a pessoa volta para `callbackUrl?token=…`). */
  authorizeUrl(callbackUrl: string): string {
    return `https://www.last.fm/api/auth/?${new URLSearchParams({ api_key: this.opts.apiKey, cb: callbackUrl })}`;
  }

  private async waitTurn() {
    const interval = 1000 / LASTFM_QUEUE.requestsPerSecond;
    const t = this.now();
    const at = Math.max(t, this.nextSlot, this.pausedUntil);
    this.nextSlot = at + interval;
    if (at > t) await this.sleep(at - t);
  }

  /** Chamada GET. `signed` assina (obrigatório com `sk`, a sessão da pessoa). */
  async call<T = unknown>(method: string, params: Record<string, string | number> = {}, signed = false): Promise<LastfmResult<T>> {
    const paused = this.pausedUntilDate;
    if (paused) return { ok: false, error: { kind: "temporary", code: "29", message: "Limite do Last.fm: fila em pausa.", retryAfter: paused } };

    const p: Record<string, string> = { method, api_key: this.opts.apiKey };
    for (const [k, v] of Object.entries(params)) p[k] = String(v);
    if (signed) p.api_sig = this.sign(p);
    const url = `${LASTFM_API_URL}?${new URLSearchParams({ ...p, format: "json" })}`;

    await this.waitTurn();
    this.requests++;
    let res: Response;
    let data: { error?: number; message?: string } | null;
    try {
      res = await this.fetchImpl(url, { headers: { "User-Agent": this.opts.userAgent ?? "UNIVER25/0.1" } });
      data = await res.json().catch(() => null);
    } catch (e) {
      return { ok: false, error: { kind: "temporary", code: "rede", message: String(e) } };
    }

    if (data && typeof data.error === "number") {
      const code = String(data.error);
      if (code === "33") {
        // Last.fm passou a exigir assinatura Pro para leitura: pausa longa em vez de tentar sem parar.
        this.pausedUntil = this.now() + LASTFM_QUEUE.proRequiredPauseMinutes * 60_000;
        return { ok: false, error: { kind: "temporary", code, message: data.message ?? "Pro Required", retryAfter: new Date(this.pausedUntil) } };
      }
      if (code === "29") return { ok: false, error: { ...this.pause(), message: data.message ?? "Limite do Last.fm." } };
      return { ok: false, error: { kind: PERMANENT.has(code) ? "permanent" : "temporary", code, message: data.message ?? "" } };
    }
    if (!res.ok) {
      if (res.status === 429) return { ok: false, error: { ...this.pause(), message: "Limite do Last.fm (HTTP 429)." } };
      return { ok: false, error: { kind: "temporary", code: `http${res.status}`, message: res.statusText } };
    }
    if (!data) return { ok: false, error: { kind: "temporary", code: "resposta", message: "Resposta sem JSON." } };
    this.backoffStep = 0;
    return { ok: true, data: data as T };
  }

  private pause(): Omit<LastfmError, "message"> {
    const steps = LASTFM_QUEUE.rateLimitBackoffMinutes;
    const minutes = steps[Math.min(this.backoffStep, steps.length - 1)];
    this.backoffStep++;
    this.pausedUntil = this.now() + minutes * 60_000;
    return { kind: "temporary", code: "29", retryAfter: new Date(this.pausedUntil) };
  }
}

/** Cliente com as chaves do ambiente (LASTFM_API_KEY, LASTFM_SHARED_SECRET). Um por processo. */
let shared: LastfmClient | null = null;
export function lastfmClient(): LastfmClient {
  if (!shared) {
    const apiKey = process.env.LASTFM_API_KEY;
    const sharedSecret = process.env.LASTFM_SHARED_SECRET;
    if (!apiKey || !sharedSecret) throw new Error("LASTFM_API_KEY e LASTFM_SHARED_SECRET precisam estar no ambiente.");
    shared = new LastfmClient({ apiKey, sharedSecret });
  }
  return shared;
}
