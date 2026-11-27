// Cliente mínimo da API do Last.fm para o teste. Lê a chave do .env da raiz (nunca imprime).
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
function readEnv() {
  const env = {};
  for (const line of readFileSync(join(root, ".env"), "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}
export const env = readEnv();
if (!env.LASTFM_API_KEY) throw new Error("LASTFM_API_KEY vazio no .env");

const API = "https://ws.audioscrobbler.com/2.0/";
export const stats = { requests: 0, errors: {}, totalMs: 0 };

/** Chamada GET. Devolve { ok, status, data, error, ms }. Nunca lança por erro da API. */
export async function call(method, params = {}, { signed = false } = {}) {
  const p = { method, api_key: env.LASTFM_API_KEY, ...params };
  if (signed) p.api_sig = sign(p);
  const url = API + "?" + new URLSearchParams({ ...p, format: "json" });
  const t0 = performance.now();
  let res, data;
  try {
    res = await fetch(url, { headers: { "User-Agent": "univer25-teste/0.1" } });
    data = await res.json().catch(() => null);
  } catch (e) {
    stats.requests++;
    return { ok: false, status: 0, error: { code: "rede", message: String(e) }, ms: performance.now() - t0 };
  }
  const ms = performance.now() - t0;
  stats.requests++; stats.totalMs += ms;
  if (data && data.error) {
    stats.errors[data.error] = (stats.errors[data.error] ?? 0) + 1;
    return { ok: false, status: res.status, error: { code: data.error, message: data.message }, ms };
  }
  if (!res.ok) {
    stats.errors["http" + res.status] = (stats.errors["http" + res.status] ?? 0) + 1;
    return { ok: false, status: res.status, error: { code: "http" + res.status, message: res.statusText }, ms };
  }
  return { ok: true, status: res.status, data, ms };
}

/** Assinatura das chamadas autenticadas (api_sig), com o shared secret. */
export function sign(params) {
  const base = Object.keys(params).filter((k) => k !== "format" && k !== "callback").sort()
    .map((k) => k + params[k]).join("");
  return createHash("md5").update(base + env.LASTFM_SHARED_SECRET, "utf8").digest("hex");
}

export const asArray = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
