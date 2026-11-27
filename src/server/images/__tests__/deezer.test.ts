import { describe, expect, it } from "vitest";
import { DeezerArtistImages, commonTracks, trackKey } from "../deezer";

const PIC = (id: number) => `https://cdn-images.dzcdn.net/images/artist/${id}/500x500.jpg`;

/** Deezer falso: busca e top músicas por id. */
function deezer(search: Record<string, { id: number; name: string; nb_fan: number }[]>, tops: Record<number, string[]>) {
  const calls: string[] = [];
  const fetchFn = (async (url: string) => {
    calls.push(url);
    const u = new URL(url);
    if (u.pathname === "/search/artist") {
      const data = (search[u.searchParams.get("q")!] ?? []).map((a) => ({ ...a, picture_big: PIC(a.id) }));
      return new Response(JSON.stringify({ data }));
    }
    const id = Number(u.pathname.split("/")[2]);
    return new Response(JSON.stringify({ data: (tops[id] ?? []).map((title) => ({ title })) }));
  }) as typeof fetch;
  return { calls, images: new DeezerArtistImages({ fetch: fetchFn, sleep: async () => {} }) };
}

describe("foto de artista no Deezer", () => {
  it("mesmo nome: aceita direto (sem conferir músicas), o de mais fãs", async () => {
    const { images, calls } = deezer({ Rosalía: [{ id: 1, name: "ROSALÍA", nb_fan: 10 }, { id: 2, name: "Rosalía", nb_fan: 99 }] }, {});
    expect(await images.find("Rosalía", async () => ["x"])).toEqual({ ok: true, url: PIC(2) });
    expect(calls).toHaveLength(1);
  });

  it("nome diferente (Ke$ha × Kesha): aceita só com 3 músicas em comum no Last.fm", async () => {
    const { images } = deezer(
      { "Ke$ha": [{ id: 146041, name: "Alesha Dixon", nb_fan: 5 }, { id: 280627, name: "Kesha", nb_fan: 9 }] },
      { 146041: ["Breathe Slow", "The Boy Does Nothing"], 280627: ["TiK ToK", "Die Young", "We R Who We R", "Blow"] },
    );
    const lastfm = async () => ["Tik Tok", "Die Young (Remastered)", "We R Who We R", "Praying"];
    expect(await images.find("Ke$ha", lastfm)).toEqual({ ok: true, url: PIC(280627) });
  });

  it("outro alfabeto (宇多田ヒカル × Hikaru Utada) também, se as músicas batem", async () => {
    const { images } = deezer(
      { 宇多田ヒカル: [{ id: 211217, name: "Hikaru Utada", nb_fan: 42137 }] },
      { 211217: ["First Love", "Simple And Clean", "Beautiful World"] },
    );
    expect(await images.find("宇多田ヒカル", async () => ["First Love", "Simple and Clean", "Beautiful World - Da Capo Version"])).toEqual({
      ok: true,
      url: PIC(211217),
    });
  });

  it("sem músicas em comum: não aceita (melhor sem foto que a pessoa errada)", async () => {
    const { images } = deezer({ Fulano: [{ id: 7, name: "Fulana", nb_fan: 1 }] }, { 7: ["A", "B", "C"] });
    expect(await images.find("Fulano", async () => ["X", "Y", "Z"])).toEqual({ ok: true, url: null });
  });

  it("sem como conferir no Last.fm (falhou): tenta de novo depois", async () => {
    const { images } = deezer({ Fulano: [{ id: 7, name: "Fulana", nb_fan: 1 }] }, {});
    expect(await images.find("Fulano", async () => null)).toEqual({ ok: false });
  });

  it("título comparável ignora feat, versão e maiúsculas", () => {
    expect(trackKey("Die Young (feat. X) - Remastered 2020")).toBe("die young");
    expect(commonTracks(["Tik Tok", "Blow"], ["TiK ToK [Live]", "Blow", "Other"])).toBe(2);
  });
});
