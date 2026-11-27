/**
 * Conferência da fonte Last.fm real (Fase 2, etapa 2, parte 2), sem banco.
 * Busca as últimas N semanas fechadas dos perfis de `lastfm-teste/grupo.local.json`
 * pela LastfmScrobbleSource (a mesma que a fila vai usar) e monta um chart de
 * grupo com o motor, como se os perfis estivessem num grupo Top 10.
 *
 * Uso: npm run lastfm:conferir
 * Resultado completo em lastfm-teste/saida/fonte-real.json (fora do Git).
 * Só usa a chave da API (perfis públicos); a autorização entra na parte 3.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { buildGroupCharts } from "../src/domain/chart-engine";
import { MemoryItemCatalog } from "../src/domain/item-catalog";
import type { WeekFetchResult } from "../src/domain/scrobble-source";
import type { Category, Group } from "../src/domain/types";
import { addDays, weekFromFriday } from "../src/domain/week-calendar";
import { weekStartOfInstant } from "../src/domain/weekly-ranking";
import { lastfmClient } from "../src/server/lastfm/client";
import { LastfmScrobbleSource } from "../src/server/lastfm/source";

const config = JSON.parse(readFileSync("lastfm-teste/grupo.local.json", "utf8")) as { perfis: string[]; semanas: number };
const lastClosed = addDays(weekStartOfInstant(new Date()), -7);
const fridays = Array.from({ length: config.semanas }, (_, i) => addDays(lastClosed, -7 * (config.semanas - 1 - i)));
const weeks = fridays.map(weekFromFriday);

const client = lastfmClient();
const catalog = new MemoryItemCatalog();
const userIds = config.perfis.map((_, i) => `perfil-${i + 1}`);
const source = new LastfmScrobbleSource({ client, catalog, linkOf: async (id) => ({ username: config.perfis[userIds.indexOf(id)] }) });

const t0 = Date.now();
const results = new Map<string, WeekFetchResult>();
for (const userId of userIds) {
  for (const week of weeks) {
    const r = await source.fetchWeek(userId, week.id);
    results.set(`${userId}|${week.id}`, r);
    const label = `${config.perfis[userIds.indexOf(userId)]} ${week.id.slice(2)}`;
    if (r.status === "failed") console.log(`${label}: FALHOU (${r.failure}, ${r.code}) ${r.message}`);
    else console.log(`${label}: ${r.rankings.artist.length} artistas, ${r.rankings.track.length} músicas, ${r.rankings.album.length} álbuns no top 25`);
  }
}
const seconds = Math.round((Date.now() - t0) / 1000);

const name = (id: string) => {
  const item = catalog.get(id);
  return item ? (item.artistName ? `${item.artistName} — ${item.name}` : item.name) : id;
};

const group: Group = {
  id: "g-conferencia",
  name: "Conferência",
  slug: "conferencia",
  createdAt: `${fridays[0]}T00:00:00-03:00`,
  startDate: fridays[0],
  chartSize: 10,
  policy: "next-full-week",
  status: "draft",
  entriesOpen: true,
  inviteCode: "CONF-0000",
  memberships: userIds.map((userId, i) => ({ userId, role: i === 0 ? "admin" : "member", joinedAt: `${fridays[0]}T00:00:00-03:00` })),
};

const out: Record<string, unknown> = { geradoEm: new Date().toISOString(), semanas: fridays, requisicoes: client.requests, segundos: seconds, charts: {} };
for (const category of ["artist", "track", "album"] as Category[]) {
  const charts = buildGroupCharts({
    group,
    weeks,
    category,
    rankingOf: (u, w) => {
      const r = results.get(`${u}|${w}`);
      return r?.status === "ok" ? r.rankings[category] : undefined;
    },
    syncFailed: (u, w) => results.get(`${u}|${w}`)?.status === "failed",
    names: catalog.names,
  });
  (out.charts as Record<string, unknown>)[category] = charts.map((c) => ({
    semana: c.weekId,
    itens: c.entries.map((e) => ({ pos: e.position, item: name(e.itemId), pontos: e.points, plays: e.plays, mov: e.movement, ouvintes: e.listeners.length, imagem: Boolean(catalog.get(e.itemId)?.imageUrl) })),
  }));
  const last = charts.at(-1);
  console.log(`\nChart de ${category}, semana ${last?.weekId.slice(2)} (Top 10):`);
  for (const e of last?.entries ?? []) console.log(`  ${String(e.position).padStart(2)}. ${name(e.itemId)} · ${e.points} pts · ${e.plays} plays · ${e.movement} · ${e.listeners.length} ouvinte(s)`);
}

const all = [...catalog.takeChanges().newItems];
const withImage = (c: Category) => {
  const items = all.filter((i) => i.category === c);
  return `${items.filter((i) => i.imageUrl).length}/${items.length}`;
};
out.itensCriados = all.length;
out.comImagem = { artist: withImage("artist"), track: withImage("track"), album: withImage("album") };
console.log(`\n${client.requests} requisições em ${seconds}s. Itens criados: ${all.length}. Com imagem: músicas ${withImage("track")}, álbuns ${withImage("album")}, artistas ${withImage("artist")}.`);

mkdirSync("lastfm-teste/saida", { recursive: true });
writeFileSync("lastfm-teste/saida/fonte-real.json", JSON.stringify(out, null, 2));
