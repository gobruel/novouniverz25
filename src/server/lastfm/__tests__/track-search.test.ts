import { describe, expect, it } from "vitest";
import { parseTrackSearch } from "../track-search";

describe("Busca de música (track.search)", () => {
  it("tira repetidos e resultados sem artista; troca a estrela por null", () => {
    const hits = parseTrackSearch({
      results: {
        trackmatches: {
          track: [
            { name: "Espresso", artist: "Sabrina Carpenter", image: [{ "#text": "https://lastfm.freetls.fastly.net/i/u/300x300/2a96cbd8b46e442fc41c2b86b821562f.png", size: "extralarge" }] },
            { name: "espresso", artist: "sabrina carpenter" },
            { name: "Sem artista" },
          ],
        },
      },
    });
    expect(hits).toEqual([{ name: "Espresso", artist: "Sabrina Carpenter", imageUrl: null }]);
  });
  it("aceita um resultado só (objeto) e lista vazia", () => {
    expect(parseTrackSearch({ results: { trackmatches: { track: { name: "A", artist: "B" } } } })).toHaveLength(1);
    expect(parseTrackSearch({})).toEqual([]);
  });
});
