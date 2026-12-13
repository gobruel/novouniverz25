/**
 * Cache no aparelho (plano do tempo de carregamento, etapa 6): a última leitura
 * do banco fica guardada no navegador (IndexedDB; o localStorage não comporta
 * 100 semanas de rankings). Na visita seguinte a tela abre com ela na hora e a
 * leitura nova chega por trás. Só da pessoa logada: outra conta não usa, e sair
 * da conta apaga. Uma versão nova do site também descarta o cache (o formato
 * pode ter mudado).
 *
 * Os rankings guardados são conferidos no banco no máximo uma vez por dia
 * (pedido em 12/12/2026): com o Last.fm pausado eles quase nunca mudam, e
 * reler a cada visita gastava ~40 pedidos por trás. Semana nova não espera:
 * ela não está no cache e é lida na hora.
 */
import type { AppDb } from "./store";

const DB_NAME = "univer25";
const STORE = "cache";
const KEY = "db";
/** Muda quando o formato do AppDb muda; cada deploy da Vercel também troca. */
const FORMAT = `2|${process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ?? "local"}`;

/** Conferência dos rankings: quando foi a última e o que ainda falta reler. */
export interface RankingsCheck {
  checkedAt: number;
  stale: string[];
}

interface Saved extends RankingsCheck {
  format: string;
  userId: string;
  savedAt: number;
  db: AppDb;
}

function open(): Promise<IDBDatabase> | null {
  if (typeof indexedDB === "undefined") return null;
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  const opening = open();
  if (!opening) return undefined;
  const idb = await opening;
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = fn(idb.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    idb.close();
  }
}

/** A última leitura guardada, se for da mesma pessoa e da mesma versão do site. */
export async function loadCachedDb(userId: string): Promise<({ db: AppDb } & RankingsCheck) | null> {
  try {
    const saved = (await run("readonly", (s) => s.get(KEY))) as Saved | undefined;
    if (!saved || saved.format !== FORMAT || saved.userId !== userId) return null;
    return { db: saved.db, checkedAt: saved.checkedAt, stale: saved.stale };
  } catch (e) {
    console.warn("Cache do aparelho indisponível", e);
    return null;
  }
}

let timer: ReturnType<typeof setTimeout> | null = null;
let pending: AppDb | null = null;

/** Guarda a leitura (agrupando mudanças seguidas). Sem sessão, não guarda. */
export function saveCachedDbSoon(db: AppDb, check: () => RankingsCheck) {
  const userId = db.session.userId;
  if (!userId) return;
  pending = db;
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    const next = pending;
    pending = null;
    if (!next || next.session.userId !== userId) return;
    const saved: Saved = { format: FORMAT, userId, savedAt: Date.now(), db: next, ...check() };
    run("readwrite", (s) => s.put(saved, KEY)).catch((e) => console.warn("Não deu para guardar o cache do aparelho", e));
  }, 2000);
}

/** Apaga o cache (saída da conta, troca de conta). */
export function clearCachedDb(): Promise<void> {
  if (timer) clearTimeout(timer);
  timer = null;
  pending = null;
  return run("readwrite", (s) => s.delete(KEY))
    .then(() => undefined)
    .catch((e) => console.warn("Não deu para apagar o cache do aparelho", e));
}
