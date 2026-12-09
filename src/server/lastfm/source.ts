import "server-only";
/**
 * Fonte Last.fm dos rankings semanais (mesma interface da fonte fictícia).
 * Uma busca do histórico por semana e por pessoa monta as três categorias:
 * scrobbles → itens reconhecidos pelo catálogo (ID interno, MBID, grafia) →
 * top 25 pelo motor. Scrobbles brutos não são guardados.
 */
import { buildIndividualRanking, type PriorChartStats } from "@/domain/weekly-ranking";
import { countWeekScrobbles, weekWindow } from "@/domain/lastfm-week";
import type { ItemCatalog } from "@/domain/item-catalog";
import type { ScrobbleSource, WeekFetchResult } from "@/domain/scrobble-source";
import type { Category, UserRankingEntry } from "@/domain/types";
import { weekFromFriday } from "@/domain/week-calendar";
import type { LastfmClient } from "./client";
import { fetchScrobbles } from "./recent-tracks";

export interface LastfmLink {
  username: string;
  /** Sessão da autorização. Sem ela (só no teste com perfis públicos), a busca usa só a chave da API. */
  sessionKey?: string;
}

export interface LastfmSourceDeps {
  client: LastfmClient;
  catalog: ItemCatalog;
  /** Conexão Last.fm do usuário, ou null se não conectou. */
  linkOf(userId: string): Promise<LastfmLink | null>;
  /** Pico e semanas de cada item no top 25 da pessoa até a semana anterior (desempate único, 09/12/2026). */
  priorOf?(userId: string, friday: string, category: Category): PriorChartStats;
}

const CATEGORIES: Category[] = ["artist", "track", "album"];

/** Mensagens para a pessoa (a do Last.fm vai só para o registro do erro). */
function failureMessage(code: string): string {
  switch (code) {
    case "17":
      return "Seu histórico no Last.fm está privado. Libere o histórico nas configurações de privacidade do Last.fm e tente de novo.";
    case "9":
    case "4":
    case "14":
    case "15":
      return "A autorização do Last.fm não vale mais. Conecte o Last.fm de novo.";
    case "6":
      return "Não encontramos esse perfil no Last.fm.";
    case "29":
      return "O Last.fm pediu uma pausa. A busca continua sozinha daqui a pouco.";
    default:
      return "O Last.fm não respondeu. A busca continua sozinha daqui a pouco.";
  }
}

export class LastfmScrobbleSource implements ScrobbleSource {
  /** Semana já buscada (as três categorias saem da mesma busca). */
  private readonly cache = new Map<string, Promise<WeekFetchResult>>();
  /** Requisições feitas pela fonte (para relatórios). */
  requests = 0;

  constructor(private readonly deps: LastfmSourceDeps) {}

  fetchWeek(userId: string, weekId: string): Promise<WeekFetchResult> {
    const key = `${userId}|${weekId}`;
    let p = this.cache.get(key);
    if (!p) {
      p = this.load(userId, weekId);
      this.cache.set(key, p);
      // Falha não fica guardada: a próxima tentativa busca de novo.
      p.then((r) => r.status === "failed" && this.cache.delete(key));
    }
    return p;
  }

  async fetchWeeklyRanking(userId: string, weekId: string, category: Category) {
    const r = await this.fetchWeek(userId, weekId);
    return r.status === "ok" ? { status: "ok" as const, entries: r.rankings[category] } : r;
  }

  private async load(userId: string, weekId: string): Promise<WeekFetchResult> {
    const link = await this.deps.linkOf(userId);
    if (!link) return { status: "failed", failure: "permanent", code: "sem-conexao", message: "Conecte o Last.fm para buscar seus dados." };

    const window = weekWindow(weekFromFriday(weekId.replace(/^w-/, "")));
    const fetched = await fetchScrobbles(this.deps.client, link.username, window, link.sessionKey);
    if (!fetched.ok) {
      const e = fetched.error;
      return { status: "failed", failure: e.kind, code: e.code, message: failureMessage(e.code), ...(e.retryAfter ? { retryAfter: e.retryAfter } : {}) };
    }
    this.requests += fetched.data.requests;

    const counts = countWeekScrobbles(fetched.data.scrobbles, window);
    const rankings = {} as Record<Category, UserRankingEntry[]>;
    // Só o que entra num top 25 vira item guardado (o resto não existe).
    this.deps.catalog.begin();
    for (const category of CATEGORIES) {
      // Grafias e MBIDs diferentes do mesmo item caem no mesmo ID interno e somam.
      const byItem = new Map<string, number>();
      for (const c of counts[category]) {
        const id = this.deps.catalog.resolve(c.raw, c.imageUrl);
        byItem.set(id, (byItem.get(id) ?? 0) + c.plays);
      }
      const prior = this.deps.priorOf?.(userId, weekId.replace(/^w-/, ""), category);
      rankings[category] = buildIndividualRanking(byItem, this.deps.catalog.names, prior);
    }
    this.deps.catalog.commit(CATEGORIES.flatMap((c) => rankings[c].map((e) => e.itemId)));
    return { status: "ok", rankings };
  }
}
