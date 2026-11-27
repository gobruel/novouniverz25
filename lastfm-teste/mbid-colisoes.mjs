// O mesmo MBID aparece com nomes diferentes? (MBID errado juntaria itens distintos, como remix e original.)
// Uso: node --no-warnings --import ./lastfm-teste/lib/ts-resolve.mjs lastfm-teste/mbid-colisoes.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { call, asArray } from "./lib/lastfm.mjs";
import { itemKey } from "../src/domain/item-identity.ts";

const here = dirname(fileURLToPath(import.meta.url));
const perfis = JSON.parse(readFileSync(join(here, "perfis.local.json"), "utf8"));
const from = Date.parse("2026-11-13T03:00:00Z") / 1000, to = from + 14 * 86400;
const res = {};
for (const [i, user] of perfis.publicos.entries()) {
  const tracks = [];
  for (let page = 1; ; page++) {
    const r = await call("user.getRecentTracks", { user, from, to, limit: 200, page });
    tracks.push(...asArray(r.data.recenttracks.track).filter((x) => x.date));
    if (page >= Number(r.data.recenttracks["@attr"].totalPages)) break;
  }
  const by = { artist: new Map(), track: new Map(), album: new Map() };
  const add = (cat, mbid, name, artist) => {
    if (!mbid) return;
    const m = by[cat].get(mbid) ?? new Map();
    m.set(itemKey(cat, name, artist), artist ? `${artist} — ${name}` : name);
    by[cat].set(mbid, m);
  };
  for (const t of tracks) {
    const artist = t.artist["#text"];
    add("artist", t.artist.mbid, artist);
    add("track", t.mbid, t.name, artist);
    if (t.album["#text"]) add("album", t.album.mbid, t.album["#text"], artist);
  }
  res["Perfil " + "ABC"[i]] = Object.fromEntries(Object.entries(by).map(([cat, m]) => {
    const multi = [...m.values()].filter((names) => names.size > 1).map((names) => [...names.values()]);
    return [cat, { mbidsDistintos: m.size, comMaisDeUmNome: multi.length, exemplos: multi.slice(0, 6) }];
  }));
}
writeFileSync(join(here, "saida", "mbid-colisoes.json"), JSON.stringify(res, null, 2));
console.log(JSON.stringify(res, null, 2));
