// Parte C — teste pequeno com o Last.fm (prioridades.md › Parte C).
// Uso: node --import ./lastfm-teste/lib/ts-resolve.mjs lastfm-teste/teste.mjs
// (ou `npm run teste` dentro de lastfm-teste/). Resultado em lastfm-teste/saida/ (fora do Git).
//
// Não guarda scrobbles brutos: só contagens, rankings e estatísticas.
// Os perfis aparecem como "Perfil A/B/C" no resultado.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { call, asArray, stats, sleep, env } from "./lib/lastfm.mjs";
import { buildItemIndex, resolveItemId, learnIdentifiers, normalizeName, itemKey } from "../src/domain/item-identity.ts";
import { buildIndividualRanking, weekStartOfInstant } from "../src/domain/weekly-ranking.ts";

const here = dirname(fileURLToPath(import.meta.url));
const perfis = JSON.parse(readFileSync(join(here, "perfis.local.json"), "utf8"));
const out = { geradoEm: new Date().toISOString(), perfis: [], checagens: {} };
const label = (i) => "Perfil " + "ABC"[i];

// ---------- Semanas do chart (sexta 00h a quinta 23h59, Brasília = UTC-3, sem horário de verão) ----------
const BRT_OFFSET_H = 3;
function weekWindow(fridayYmd) {
  const start = Date.parse(`${fridayYmd}T00:00:00Z`) / 1000 + BRT_OFFSET_H * 3600;
  return { week: fridayYmd, from: start, to: start + 7 * 86400 }; // `from` entra, `to` não (medido): a próxima sexta 00h
}
function addDays(ymd, n) {
  const d = new Date(`${ymd}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10);
}
const lastClosed = weekStartOfInstant(new Date(Date.now() - 7 * 86400 * 1000)); // semana que fechou mais recentemente
const WEEKS = [addDays(lastClosed, -7), lastClosed].map(weekWindow);
out.semanas = WEEKS.map((w) => ({ semana: w.week, de: new Date(w.from * 1000).toISOString(), ate: new Date(w.to * 1000).toISOString() }));

const PLACEHOLDER = "2a96cbd8b46e442fc41c2b86b821562f"; // estrela cinza que o Last.fm devolve no lugar da imagem
const bestImage = (imgs) => asArray(imgs).map((i) => i["#text"]).filter(Boolean).at(-1) ?? "";
const imageState = (url) => (!url ? "vazia" : url.includes(PLACEHOLDER) ? "placeholder" : "ok");

/** Todas as páginas de user.getRecentTracks no intervalo. */
async function fetchScrobbles(user, from, to) {
  const tracks = []; let page = 1, pages = 1, requests = 0, total = 0;
  do {
    const r = await call("user.getRecentTracks", { user, from, to, limit: 200, page }); // extended=1 apaga o MBID do artista (medido)
    requests++;
    if (!r.ok) return { error: r.error, requests };
    const rt = r.data.recenttracks;
    pages = Number(rt["@attr"].totalPages) || 1; total = Number(rt["@attr"].total);
    for (const t of asArray(rt.track)) if (!t["@attr"]?.nowplaying) tracks.push(t);
    page++;
  } while (page <= pages);
  return { tracks, requests, total };
}

const pct = (a, b) => (b ? Math.round((1000 * a) / b) / 10 : null);

// ---------- 1. Perfis públicos ----------
for (const [i, user] of perfis.publicos.entries()) {
  const p = { perfil: label(i), semanas: [] };
  const info = await call("user.getInfo", { user });
  if (!info.ok) { p.erro = info.error; out.perfis.push(p); continue; }
  const u = info.data.user;
  p.registradoEm = new Date(Number(u.registered.unixtime) * 1000).toISOString().slice(0, 10);
  p.scrobblesTotais = Number(u.playcount);
  p.temImagemPerfil = imageState(bestImage(u.image));

  // Índices de identidade (um por perfil, como se fosse o banco vazio).
  const index = buildItemIndex([]); const items = new Map(); let seq = 0;
  const spellings = { artist: new Map(), track: new Map(), album: new Map() }; // chave → grafias originais
  const idOf = (raw) => {
    let id = resolveItemId(raw, index);
    if (!id) { id = `${raw.category}-${++seq}`; items.set(id, { name: raw.name, artistName: raw.artistName, category: raw.category }); }
    learnIdentifiers(index, raw, id);
    const k = itemKey(raw.category, raw.name, raw.artistName);
    const set = spellings[raw.category].get(k) ?? new Set(); set.add(raw.artistName ? `${raw.artistName} — ${raw.name}` : raw.name);
    spellings[raw.category].set(k, set);
    return id;
  };
  const names = (id) => items.get(id);

  // Busca larga (1 dia antes e depois) para conferir a virada de sexta e o `from/to` por semana.
  const wide = await fetchScrobbles(user, WEEKS[0].from - 86400, WEEKS.at(-1).to + 86400);
  if (wide.error) { p.erro = wide.error; out.perfis.push(p); continue; }

  for (const w of WEEKS) {
    const r = await fetchScrobbles(user, w.from, w.to);
    if (r.error) { p.semanas.push({ semana: w.week, erro: r.error }); continue; }
    const s = { semana: w.week, scrobbles: r.tracks.length, totalInformado: r.total, requisicoes: r.requests };

    // Virada: os scrobbles da busca por semana batem com a semana calculada pelo motor?
    const local = wide.tracks.filter((t) => weekStartOfInstant(new Date(Number(t.date.uts) * 1000)) === w.week);
    const a = new Set(r.tracks.map((t) => t.date.uts + t.name)), b = new Set(local.map((t) => t.date.uts + t.name));
    s.bateComSemanaCalculada = a.size === b.size && [...a].every((x) => b.has(x));
    s.pertoDaVirada = r.tracks.filter((t) => { const u = Number(t.date.uts); return u - w.from < 3600 || w.to - u < 3600; }).length;

    // MBID e imagens por scrobble.
    const c = { track: 0, artist: 0, album: 0, semAlbum: 0, img: { ok: 0, vazia: 0, placeholder: 0 } };
    const counts = { artist: new Map(), track: new Map(), album: new Map() };
    const bump = (cat, id) => counts[cat].set(id, (counts[cat].get(id) ?? 0) + 1);
    const itemMbid = new Map(); const itemImg = new Map();
    for (const t of r.tracks) {
      const artist = t.artist.name ?? t.artist["#text"]; const album = t.album["#text"];
      if (t.mbid) c.track++; if (t.artist.mbid) c.artist++; if (t.album.mbid) c.album++;
      c.img[imageState(bestImage(t.image))]++;
      const aId = idOf({ category: "artist", name: artist, mbid: t.artist.mbid || undefined });
      const tId = idOf({ category: "track", name: t.name, artistName: artist, mbid: t.mbid || undefined });
      bump("artist", aId); bump("track", tId);
      itemMbid.set(aId, (itemMbid.get(aId) || !!t.artist.mbid)); itemMbid.set(tId, (itemMbid.get(tId) || !!t.mbid));
      itemImg.set(tId, imageState(bestImage(t.image))); itemImg.set(aId, imageState(bestImage(t.artist.image)));
      if (album) {
        const alId = idOf({ category: "album", name: album, artistName: artist, mbid: t.album.mbid || undefined });
        bump("album", alId); itemMbid.set(alId, (itemMbid.get(alId) || !!t.album.mbid)); itemImg.set(alId, imageState(bestImage(t.image)));
      } else c.semAlbum++;
    }
    const n = r.tracks.length;
    s.mbidPorScrobble = { musica: pct(c.track, n), artista: pct(c.artist, n), album: pct(c.album, n - c.semAlbum) };
    s.semAlbum = pct(c.semAlbum, n);
    s.imagemPorScrobble = { ok: pct(c.img.ok, n), vazia: pct(c.img.vazia, n), placeholder: pct(c.img.placeholder, n) };

    // Top 25 pelo motor (scrobbles → IDs internos → ranking) e MBID/imagem dentro dele.
    s.top25 = {};
    for (const cat of ["artist", "track", "album"]) {
      const ranking = buildIndividualRanking(counts[cat], names);
      const top = ranking.map((e) => e.itemId);
      const imgs = top.map((id) => itemImg.get(id));
      s.top25[cat] = {
        itens: ranking.length,
        comMbid: pct(top.filter((id) => itemMbid.get(id)).length, top.length),
        imagemOk: pct(imgs.filter((x) => x === "ok").length, top.length),
        empatesDePlays: ranking.filter((e, k) => k > 0 && ranking[k - 1].plays === e.plays).length,
        primeiros: ranking.slice(0, 3).map((e) => ({ ...names(e.itemId), plays: e.plays })),
      };
    }

    // Comparar com o chart semanal pronto do Last.fm, pedido com a mesma janela.
    const wc = await call("user.getWeeklyArtistChart", { user, from: w.from, to: w.to });
    if (wc.ok) {
      const attr = wc.data.weeklyartistchart["@attr"] ?? {};
      const lfm = asArray(wc.data.weeklyartistchart.artist).slice(0, 25);
      const ours = buildIndividualRanking(counts.artist, names).map((e) => ({ name: names(e.itemId).name, plays: e.plays }));
      s.chartSemanalLastfm = {
        janelaDevolvida: { de: attr.from ? new Date(attr.from * 1000).toISOString() : null, ate: attr.to ? new Date(attr.to * 1000).toISOString() : null },
        respeitouAJanela: Number(attr.from) === w.from && Number(attr.to) === w.to,
        top1Lastfm: lfm[0] ? { name: lfm[0].name, plays: Number(lfm[0].playcount) } : null,
        top1Motor: ours[0] ?? null,
        mesmosPlaysNoTop25: lfm.filter((x) => ours.some((o) => normalizeName(o.name) === normalizeName(x.name) && o.plays === Number(x.playcount))).length,
      };
    } else s.chartSemanalLastfm = { erro: wc.error };

    p.semanas.push(s);
  }

  // Grafias diferentes que a normalização uniu, e nomes de artista com mais de uma pessoa.
  p.grafiasUnidas = Object.fromEntries(Object.entries(spellings).map(([cat, m]) => [cat, [...m.values()].filter((s) => s.size > 1).map((s) => [...s]).slice(0, 8)]));
  const artistNames = [...items.values()].filter((x) => x.category === "artist").map((x) => x.name);
  p.artistasComFeatOuVarios = artistNames.filter((n) => /\b(feat\.?|ft\.?|featuring|with|&|x)\b|,/i.test(n)).slice(0, 10);
  p.artistasDistintos = artistNames.length;
  // Álbuns com o mesmo título e artistas diferentes (coletâneas e participações dividem o álbum).
  const albumTitles = new Map();
  for (const x of items.values()) if (x.category === "album") albumTitles.set(normalizeName(x.name), [...(albumTitles.get(normalizeName(x.name)) ?? []), x.artistName]);
  p.albunsDivididosPorArtista = [...albumTitles.entries()].filter(([, a]) => a.length > 1).map(([t, a]) => ({ album: t, artistas: a.length })).slice(0, 8);

  // Semanas antigas: uma semana de 1, 5, 10 e 15 anos atrás.
  p.semanasAntigas = [];
  for (const anos of [1, 5, 10, 15]) {
    const friday = weekStartOfInstant(new Date(Date.now() - anos * 365.25 * 86400 * 1000));
    const w = weekWindow(friday);
    const r = await call("user.getRecentTracks", { user, from: w.from, to: w.to, limit: 200 });
    p.semanasAntigas.push({ anos, semana: friday, scrobbles: r.ok ? Number(r.data.recenttracks["@attr"].total) : null, erro: r.ok ? undefined : r.error });
  }
  const list = await call("user.getWeeklyChartList", { user });
  if (list.ok) { const ch = asArray(list.data.weeklychartlist.chart); p.weeklyChartList = { semanas: ch.length, primeira: ch[0] ? new Date(ch[0].from * 1000).toISOString() : null }; }

  out.perfis.push(p);
}

// ---------- 2. Limite de `from`/`to`: inclusivo? ----------
{
  const user = perfis.publicos[0];
  const r = await call("user.getRecentTracks", { user, limit: 5 });
  const t = asArray(r.data?.recenttracks?.track).find((x) => x.date);
  if (t) {
    const uts = Number(t.date.uts);
    const has = async (from, to) => { const q = await call("user.getRecentTracks", { user, from, to, limit: 50 }); return asArray(q.data?.recenttracks?.track).some((x) => x.date?.uts == uts); };
    out.checagens.limitesDaJanela = {
      fromIgualAoScrobble: await has(uts, uts + 60),
      toIgualAoScrobble: await has(uts - 60, uts),
      fromUmSegundoDepois: await has(uts + 1, uts + 60),
      toUmSegundoAntes: await has(uts - 60, uts - 1),
    };
  }
}

// ---------- 3. Perfil privado e inexistente ----------
const errorCase = async (user) => {
  const res = {};
  for (const m of ["user.getInfo", "user.getRecentTracks", "user.getWeeklyArtistChart", "user.getTopArtists"]) {
    const r = await call(m, { user, limit: 1 });
    res[m] = r.ok ? "ok" : `erro ${r.error.code} (HTTP ${r.status}): ${r.error.message}`;
  }
  return res;
};
out.checagens.perfilPrivado = await errorCase(perfis.privado);
out.checagens.perfilInexistente = await errorCase(perfis.inexistente);

// ---------- 4. Autorização: a assinatura com o shared secret funciona? ----------
{
  const r = await call("auth.getToken", {}, { signed: true });
  out.checagens.autorizacao = {
    tokenRecebido: r.ok && typeof r.data.token === "string",
    erro: r.ok ? undefined : r.error,
    callbackConfigurado: Boolean(env.LASTFM_CALLBACK_URL),
    urlDeAutorizacao: "https://www.last.fm/api/auth/?api_key=<chave>&cb=<LASTFM_CALLBACK_URL>",
  };
}

// ---------- 5. Limite de requisições (rajadas curtas e moderadas) ----------
out.checagens.limiteDeRequisicoes = [];
const before = stats.requests;
for (const concurrency of [1, 5, 10, 20]) {
  await sleep(3000);
  const N = concurrency === 1 ? 20 : 60; let done = 0; const errs = {}; const t0 = performance.now();
  const worker = async () => {
    while (done < N) {
      done++;
      const r = await call("user.getInfo", { user: perfis.publicos[(done % perfis.publicos.length)] });
      if (!r.ok) errs[r.error.code] = (errs[r.error.code] ?? 0) + 1;
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  const s = (performance.now() - t0) / 1000;
  out.checagens.limiteDeRequisicoes.push({ paralelas: concurrency, requisicoes: N, segundos: Math.round(s * 10) / 10, porSegundo: Math.round((N / s) * 10) / 10, erros: errs });
}
out.checagens.requisicoesNoTeste = { total: stats.requests, rajadas: stats.requests - before, tempoMedioMs: Math.round(stats.totalMs / stats.requests), errosPorCodigo: stats.errors };

mkdirSync(join(here, "saida"), { recursive: true });
writeFileSync(join(here, "saida", "resultado.json"), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
