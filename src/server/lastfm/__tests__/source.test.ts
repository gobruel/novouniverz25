import { describe, expect, it } from "vitest";
import { MemoryItemCatalog } from "@/domain/item-catalog";
import { bestImage, countWeekScrobbles, weekWindow } from "@/domain/lastfm-week";
import { weekFromFriday } from "@/domain/week-calendar";
import { LastfmScrobbleSource } from "../source";
import { fakeClient, recentTracksBody, scrobble } from "./fake-lastfm";

const WEEK = "w-2026-11-13";
const { from, to } = weekWindow(weekFromFriday("2026-11-13"));
const IMG = "https://lastfm.freetls.fastly.net/i/u/500x500/capa.jpg";
const STAR = "https://lastfm.freetls.fastly.net/i/u/300x300/2a96cbd8b46e442fc41c2b86b821562f.png";

let seq = 0;
const ids = () => `item-${++seq}`;

describe("janela e contagem da semana", () => {
  it("janela: sexta 00h de Brasília até a próxima sexta 00h, sem incluir o fim", () => {
    expect(new Date(from * 1000).toISOString()).toBe("2026-11-13T03:00:00.000Z");
    expect(to - from).toBe(7 * 86400);
  });

  it("ignora o que está tocando agora e o que cai fora da janela", () => {
    const counts = countWeekScrobbles(
      [scrobble(from, "A", "x"), scrobble(to, "A", "x"), scrobble(from - 1, "A", "x"), scrobble(0, "A", "x", { nowplaying: true })],
      { from, to },
    );
    expect(counts.artist).toHaveLength(1);
    expect(counts.artist[0].plays).toBe(1);
  });

  it("estrela cinza e imagem vazia contam como ausente", () => {
    expect(bestImage([{ "#text": STAR }])).toBeNull();
    expect(bestImage([{ "#text": "" }])).toBeNull();
    expect(bestImage([{ "#text": "p" }, { "#text": IMG }])).toBe(IMG);
  });

  it("artista com feat conta para o principal e perde o MBID do combinado; a música sem MBID também usa o principal", () => {
    const counts = countWeekScrobbles([
      scrobble(from + 1, "Nubiyan Twist featuring Eniola", "Morning", { artistMbid: "mbid-combinado" }),
      scrobble(from + 2, "Nubiyan Twist", "Ghosts", { artistMbid: "mbid-nt" }),
    ]);
    expect(counts.artist.map((c) => [c.raw.name, c.raw.mbid, c.plays])).toEqual([
      ["Nubiyan Twist", undefined, 1],
      ["Nubiyan Twist", "mbid-nt", 1],
    ]);
    expect(counts.track.map((c) => c.raw.artistName)).toEqual(["Nubiyan Twist", "Nubiyan Twist"]);
  });

  it("música e álbum com MBID mantêm o artista como veio; sem MBID, usam o principal", () => {
    const counts = countWeekScrobbles([
      scrobble(from + 1, "A feat. B", "x", { mbid: "t1", album: "Disco", albumMbid: "a1" }),
      scrobble(from + 2, "A feat. B", "y", { album: "Disco 2" }),
    ]);
    expect(counts.track.map((c) => c.raw.artistName)).toEqual(["A feat. B", "A"]);
    expect(counts.album.map((c) => c.raw.artistName)).toEqual(["A feat. B", "A"]);
  });

  it("scrobble sem álbum não conta em álbuns; artista não tem imagem pela API", () => {
    const counts = countWeekScrobbles([scrobble(from, "A", "x", { image: IMG })]);
    expect(counts.album).toHaveLength(0);
    expect(counts.track[0].imageUrl).toBe(IMG);
    expect(counts.artist[0].imageUrl).toBeNull();
  });
});

describe("catálogo de itens", () => {
  it("item novo com MBID: o MBID vai para a tabela de MBIDs; grafia nova pelo MBID vira alias", () => {
    const catalog = new MemoryItemCatalog([], [], [], ids);
    const a = catalog.resolve({ category: "track", name: "Mr. Bassie", artistName: "X", mbid: "m1" }, null);
    expect(catalog.takeChanges()).toMatchObject({ newItems: [{ id: a, name: "Mr. Bassie" }], newMbidLinks: [{ mbid: "m1", itemId: a }], newAliases: [] });
    const b = catalog.resolve({ category: "track", name: "Mister Bassie", artistName: "X", mbid: "m1" }, IMG);
    expect(b).toBe(a);
    expect(catalog.takeChanges()).toMatchObject({
      newItems: [],
      newAliases: [{ normalizedName: "mister bassie", itemId: a }],
      newImages: [{ itemId: a, imageUrl: IMG }],
      renamedItems: [{ itemId: a, name: "Mister Bassie" }],
    });
    expect(catalog.names(a)?.name).toBe("Mister Bassie"); // grafia mais recente
  });

  it("o artista do feat cai no mesmo item do artista principal", () => {
    const catalog = new MemoryItemCatalog([], [], [], ids);
    const [noMbid, withMbid] = countWeekScrobbles([
      scrobble(from + 1, "Nubiyan Twist featuring Eniola", "Morning"),
      scrobble(from + 2, "Nubiyan Twist", "Ghosts", { artistMbid: "mbid-nt" }),
    ]).artist;
    expect(catalog.resolve(noMbid.raw, null)).toBe(catalog.resolve(withMbid.raw, null));
  });
});

describe("fonte Last.fm", () => {
  function setup(pages: unknown[][]) {
    const f = fakeClient((p) => {
      if (p.get("method") !== "user.getRecentTracks") return { body: { error: 3, message: "?" } };
      if (p.get("user") === "privado") return { body: { error: 17, message: "Login: User required to be logged in" } };
      const page = Number(p.get("page"));
      return { body: recentTracksBody(pages[page - 1], page, pages.length) };
    });
    const catalog = new MemoryItemCatalog([], [], [], ids);
    const links: Record<string, { username: string; sessionKey?: string }> = {
      u1: { username: "pessoa" },
      u2: { username: "privado" },
      u3: { username: "pessoa", sessionKey: "sk1" },
    };
    const source = new LastfmScrobbleSource({ client: f.client, catalog, linkOf: async (id) => links[id] ?? null });
    return { f, catalog, source };
  }

  it("busca todas as páginas uma vez e monta as três categorias", async () => {
    const { f, source, catalog } = setup([
      [
        scrobble(from + 10, "Beyoncé", "Texas Hold 'Em", { album: "Cowboy Carter", image: IMG }),
        scrobble(from + 20, "Beyoncé", "Texas Hold Em", { album: "COWBOY CARTER" }),
      ],
      [scrobble(from + 30, "Rosalía", "Despechá", { album: "Motomami" })],
    ]);
    const week = await source.fetchWeek("u1", WEEK);
    expect(week.status).toBe("ok");
    if (week.status !== "ok") return;
    const name = (id: string) => catalog.names(id)?.name;
    expect(week.rankings.artist.map((e) => [name(e.itemId), e.position, e.plays])).toEqual([
      ["Beyoncé", 1, 2],
      ["Rosalía", 2, 1],
    ]);
    // A normalização une as grafias.
    expect(week.rankings.track.map((e) => [name(e.itemId), e.plays])).toEqual([
      ["Texas Hold 'Em", 2],
      ["Despechá", 1],
    ]);
    expect(week.rankings.album.map((e) => [name(e.itemId), e.plays])).toEqual([
      ["Cowboy Carter", 2],
      ["Motomami", 1],
    ]);
    expect(f.calls.map((c) => [c.get("page"), c.get("from"), c.get("to"), c.get("limit")])).toEqual([
      ["1", String(from), String(to), "200"],
      ["2", String(from), String(to), "200"],
    ]);
    // As três categorias saem da mesma busca.
    await source.fetchWeeklyRanking("u1", WEEK, "track");
    await source.fetchWeeklyRanking("u1", WEEK, "album");
    expect(f.calls).toHaveLength(2);
  });

  it("perfil privado (erro 17) é falha permanente, com mensagem para a pessoa", async () => {
    const { source } = setup([[]]);
    expect(await source.fetchWeek("u2", WEEK)).toMatchObject({
      status: "failed",
      failure: "permanent",
      code: "17",
      message: expect.stringContaining("privado"),
    });
  });

  it("sem conexão: falha permanente; semana sem scrobbles: ranking vazio", async () => {
    const { source } = setup([[]]);
    expect(await source.fetchWeek("ninguem", WEEK)).toMatchObject({ status: "failed", failure: "permanent", code: "sem-conexao" });
    expect(await source.fetchWeek("u1", WEEK)).toEqual({ status: "ok", rankings: { artist: [], track: [], album: [] } });
  });

  it("com a sessão da autorização, a busca vai assinada", async () => {
    const { f, source } = setup([[]]);
    await source.fetchWeek("u3", WEEK);
    expect(f.calls[0].get("sk")).toBe("sk1");
    expect(f.calls[0].get("api_sig")).toMatch(/^[0-9a-f]{32}$/);
  });

  it("falha temporária não fica guardada: a próxima tentativa busca de novo", async () => {
    let down = true;
    const f = fakeClient(() => (down ? { body: { error: 11, message: "Service Offline" } } : { body: recentTracksBody([]) }));
    const source = new LastfmScrobbleSource({ client: f.client, catalog: new MemoryItemCatalog(), linkOf: async () => ({ username: "p" }) });
    expect(await source.fetchWeek("u", WEEK)).toMatchObject({ status: "failed", failure: "temporary" });
    down = false;
    await new Promise((r) => setTimeout(r, 0));
    expect((await source.fetchWeek("u", WEEK)).status).toBe("ok");
  });
});

describe("só o top 25 vira item guardado", () => {
  it("itens fora do top 25 da semana são esquecidos, com as grafias e MBIDs aprendidos", async () => {
    const tracks = Array.from({ length: 30 }, (_, i) => scrobble(from + i, `Artista ${String(i).padStart(2, "0")}`, `Música ${i}`, { mbid: `m${i}` }));
    // Artista 00 tem 2 plays: entra; os 30 artistas têm 1 play, só 25 entram.
    tracks.push(scrobble(from + 99, "Artista 00", "Música 0"));
    const f = fakeClient(() => ({ body: recentTracksBody(tracks) }));
    const catalog = new MemoryItemCatalog([], [], [], ids);
    const source = new LastfmScrobbleSource({ client: f.client, catalog, linkOf: async () => ({ username: "p" }) });
    const week = await source.fetchWeek("u", WEEK);
    if (week.status !== "ok") throw new Error("falhou");
    const changes = catalog.takeChanges();
    const kept = new Set(Object.values(week.rankings).flat().map((e) => e.itemId));
    expect(changes.newItems.map((i) => i.id).sort()).toEqual([...kept].sort());
    expect(changes.newItems.filter((i) => i.category === "track")).toHaveLength(25);
    expect(changes.newMbidLinks.every((m) => kept.has(m.itemId))).toBe(true);
    // Um item que ficou de fora volta como novo na próxima vez (não ficou no índice).
    catalog.begin();
    const again = catalog.resolve({ category: "track", name: "Música 9", artistName: "Artista 09", mbid: "m9" }, null);
    expect(kept.has(again)).toBe(false);
    expect(catalog.names(again)?.name).toBe("Música 9");
    catalog.commit([]);
    expect(catalog.names(again)).toBeUndefined();
  });
});

describe("tamanho das imagens do Last.fm", () => {
  it("pede 500×500 (a URL aceita qualquer tamanho); outras fontes ficam como estão", () => {
    expect(bestImage([{ "#text": "https://lastfm.freetls.fastly.net/i/u/300x300/abc.jpg" }])).toBe(
      "https://lastfm.freetls.fastly.net/i/u/500x500/abc.jpg",
    );
    expect(bestImage([{ "#text": "https://cdn-images.dzcdn.net/images/artist/x/500x500.jpg" }])).toBe(
      "https://cdn-images.dzcdn.net/images/artist/x/500x500.jpg",
    );
  });
});
