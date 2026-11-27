// Passo 0: procurar perfis públicos e privados entre os amigos de um perfil público.
// Uso: node lastfm-teste/explorar.mjs <perfil público>
import { call, asArray } from "./lib/lastfm.mjs";
const seed = process.argv[2];
if (!seed) throw new Error("Informe um perfil público: node lastfm-teste/explorar.mjs <perfil>");
const info = await call("user.getInfo", { user: seed });
console.log(seed, info.ok ? `ok playcount=${info.data.user.playcount} registrado=${info.data.user.registered?.unixtime}` : info.error);
const fr = await call("user.getFriends", { user: seed, limit: 50 });
const friends = fr.ok ? asArray(fr.data.friends.user).map((u) => u.name) : [];
console.log("amigos:", friends.length, fr.ok ? "" : fr.error);
for (const name of friends.slice(0, 30)) {
  const r = await call("user.getRecentTracks", { user: name, limit: 1, from: Math.floor(Date.now()/1000) - 14*86400 });
  const total = r.ok ? r.data.recenttracks["@attr"].total : null;
  console.log(name, r.ok ? `total14d=${total}` : `ERRO ${r.error.code} ${r.error.message}`);
}
