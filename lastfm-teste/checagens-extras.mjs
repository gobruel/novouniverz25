// Checagens que o teste principal levantou (rodar depois de teste.mjs).
// Uso: node --import ./lastfm-teste/lib/ts-resolve.mjs lastfm-teste/checagens-extras.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { call, asArray } from "./lib/lastfm.mjs";
import { normalizeName } from "../src/domain/item-identity.ts";

const here = dirname(fileURLToPath(import.meta.url));
const perfis = JSON.parse(readFileSync(join(here, "perfis.local.json"), "utf8"));
const res = {};
const week = (ymd) => { const from = Date.parse(`${ymd}T03:00:00Z`) / 1000; return { from, to: from + 7 * 86400 }; };
const W1 = week("2026-11-13"), W2 = week("2026-11-20");

// a) MBID do artista: com e sem extended=1.
res.mbidArtista = {};
for (const [i, user] of perfis.publicos.entries()) {
  const out = {};
  for (const extended of [0, 1]) {
    const r = await call("user.getRecentTracks", { user, ...W2, limit: 200, extended });
    const t = asArray(r.data?.recenttracks?.track).filter((x) => x.date);
    out[`extended${extended}`] = Math.round((1000 * t.filter((x) => x.artist.mbid).length) / t.length) / 10;
  }
  res.mbidArtista["Perfil " + "ABC"[i]] = out;
}

// b) Charts semanais prontos: o que trazem (MBID, imagem, artista do álbum) e quantas linhas.
res.chartsSemanais = {};
for (const [i, user] of perfis.publicos.entries()) {
  const o = {};
  for (const [m, key, item] of [["user.getWeeklyArtistChart", "weeklyartistchart", "artist"], ["user.getWeeklyTrackChart", "weeklytrackchart", "track"], ["user.getWeeklyAlbumChart", "weeklyalbumchart", "album"]]) {
    const r = await call(m, { user, ...W2 });
    const rows = asArray(r.data?.[key]?.[item]);
    const top = rows.slice(0, 25);
    o[item] = {
      linhas: rows.length,
      comMbidNoTop25: top.filter((x) => x.mbid).length,
      imagemNoTop25: top.filter((x) => asArray(x.image).some((im) => im["#text"])).length,
      campos: rows[0] ? Object.keys(rows[0]) : [],
    };
  }
  res.chartsSemanais["Perfil " + "ABC"[i]] = o;
}

// c) Limite da janela no chart semanal: um scrobble exatamente no `from` ou no `to` conta?
{
  const user = perfis.publicos[2];
  const r = await call("user.getRecentTracks", { user, limit: 5 });
  const t = asArray(r.data.recenttracks.track).find((x) => x.date);
  const uts = Number(t.date.uts), artist = t.artist["#text"];
  const plays = async (from, to) => {
    const q = await call("user.getWeeklyArtistChart", { user, from, to });
    const a = asArray(q.data?.weeklyartistchart?.artist).find((x) => x.name === artist);
    return a ? Number(a.playcount) : 0;
  };
  // Mesma janela de 1 hora deslocada: só o scrobble da borda muda o resultado.
  const base = await plays(uts - 3600, uts + 3600);
  res.limiteChartSemanal = {
    playsJanelaQueContem: base,
    terminandoNoScrobble: await plays(uts - 3600, uts),
    comecandoNoScrobble: await plays(uts, uts + 3600),
    terminandoUmSegundoDepois: await plays(uts - 3600, uts + 1),
  };
}

// d) Perfil privado: o chart semanal pronto traz dados de verdade?
{
  const r = await call("user.getWeeklyArtistChart", { user: perfis.privado, ...W2 });
  const t = await call("user.getTopArtists", { user: perfis.privado, limit: 5, period: "7day" });
  res.perfilPrivado = {
    chartSemanalLinhas: asArray(r.data?.weeklyartistchart?.artist).length,
    topArtistasLinhas: asArray(t.data?.topartists?.artist).length,
  };
}

// e) Diferenças entre o chart pronto e a contagem dos scrobbles (Perfil C, semana 13/11).
{
  const user = perfis.publicos[2];
  const tracks = [];
  for (let page = 1; ; page++) {
    const r = await call("user.getRecentTracks", { user, ...W1, limit: 200, page });
    tracks.push(...asArray(r.data.recenttracks.track).filter((x) => x.date));
    if (page >= Number(r.data.recenttracks["@attr"].totalPages)) break;
  }
  const counts = new Map();
  for (const t of tracks) counts.set(t.artist["#text"], (counts.get(t.artist["#text"]) ?? 0) + 1);
  const wc = await call("user.getWeeklyArtistChart", { user, ...W1 });
  const diffs = [];
  for (const a of asArray(wc.data.weeklyartistchart.artist)) {
    const mine = counts.get(a.name) ?? 0;
    if (mine !== Number(a.playcount)) diffs.push({ artista: a.name, chartPronto: Number(a.playcount), contagem: mine });
  }
  res.diferencasChartXContagem = diffs.slice(0, 10);

  // f) Álbum de coletânea: quantos "artistas" o mesmo álbum ganha na contagem e no chart pronto.
  const albums = new Map();
  for (const t of tracks) if (t.album["#text"]) {
    const k = normalizeName(t.album["#text"]);
    albums.set(k, new Set([...(albums.get(k) ?? []), t.artist["#text"]]));
  }
  const split = [...albums.entries()].filter(([, s]) => s.size > 1).map(([k, s]) => ({ album: k, artistasNaContagem: s.size }));
  const ac = await call("user.getWeeklyAlbumChart", { user, ...W1 });
  const rows = asArray(ac.data.weeklyalbumchart.album);
  res.albunsDivididos = split.map((x) => ({
    ...x,
    artistasNoChartPronto: rows.filter((r) => normalizeName(r.name) === x.album).map((r) => r.artist["#text"]),
  }));
}

writeFileSync(join(here, "saida", "checagens-extras.json"), JSON.stringify(res, null, 2));
console.log(JSON.stringify(res, null, 2));
