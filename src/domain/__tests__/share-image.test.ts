import { describe, expect, it } from "vitest";
import { allowedImage, clip, hasShareRows, movementLabel, parseShareData, parseShareOptions, postSentence, rowHighlight, siteLabel, type ShareImageData } from "../share-image";

const data = (over: Partial<ShareImageData> = {}): ShareImageData => ({
  kind: "group",
  title: "Teste",
  heading: "Semana #5",
  range: "20–26 nov",
  totalPlays: 317,
  rows: { artist: [{ name: "Charli xcx", plays: 24, movement: "up", delta: 1, weeksOnChart: 4 }], track: [], album: [] },
  ...over,
});

describe("exportar como imagem", () => {
  it("rótulo do movimento", () => {
    expect(movementLabel({ movement: "up", delta: 2 })).toBe("▲2");
    expect(movementLabel({ movement: "down", delta: 3 })).toBe("▼3");
    expect(movementLabel({ movement: "new" })).toBe("NEW");
    expect(movementLabel({ movement: "re-entry" })).toBe("RE");
    expect(movementLabel({ movement: "same" })).toBe("=");
    expect(movementLabel({})).toBe("");
  });

  it("destaque da linha", () => {
    expect(rowHighlight({ name: "a", plays: 1, movement: "same", weeksAtOne: 3 }, 1)).toBe("3ª semana no #1");
    expect(rowHighlight({ name: "a", plays: 1, movement: "new" }, 1)).toBe("Estreia no #1");
    expect(rowHighlight({ name: "a", plays: 1, movement: "new" }, 4)).toBe("Estreia");
    expect(rowHighlight({ name: "a", plays: 1, movement: "re-entry" }, 4)).toBe("Voltou com tudo");
    expect(rowHighlight({ name: "a", plays: 1, movement: "up", delta: 2, weeksAtOne: 1 }, 1)).toBe("Novo #1");
    expect(rowHighlight({ name: "a", plays: 1, movement: "up", delta: 6 }, 3)).toBe("Subiu 6");
    expect(rowHighlight({ name: "a", plays: 1, movement: "up", delta: 1, peak: 3, weeksOnChart: 4 }, 3)).toBe("Novo pico");
    expect(rowHighlight({ name: "a", plays: 1, movement: "down", delta: 1, weeksOnChart: 12 }, 5)).toBe("12 semanas no chart");
    expect(rowHighlight({ name: "a", plays: 1 }, 5)).toBe("");
  });

  it("endereço do site sai de APP_URL", () => {
    expect(siteLabel("https://novouniverz25.vercel.app")).toBe("novouniverz25.vercel.app");
    expect(siteLabel("https://www.univer25.com.br/")).toBe("univer25.com.br");
    expect(siteLabel(undefined)).toBe("univer25");
  });

  it("modelos novos só aceitam story e paisagem", () => {
    const base = { accent: "lima", category: "artist", showPlays: true };
    expect(parseShareOptions({ ...base, template: "top5", format: "paisagem" })?.template).toBe("top5");
    expect(parseShareOptions({ ...base, template: "top5", format: "quadrado" })).toBeNull();
    expect(parseShareOptions({ ...base, template: "post", format: "quadrado" })?.format).toBe("quadrado");
  });

  it("semana sem nenhuma linha não tem o que exportar", () => {
    expect(hasShareRows(data())).toBe(true);
    expect(hasShareRows(data({ rows: { artist: [], track: [], album: [] } }))).toBe(false);
  });

  it("corta nomes longos com reticências", () => {
    expect(clip("WOR$T GIRL IN AMERICA", 10)).toBe("WOR$T GIR…");
    expect(clip("IZA", 10)).toBe("IZA");
  });

  it("frase do post", () => {
    expect(postSentence(data(), "artist")).toBe("Charli xcx é o novo #1 de artistas do grupo, com 24 plays. É a 4ª semana no chart.");
    expect(postSentence(data(), "track")).toBe("Ainda não há músicas nesta semana.");
  });

  it("só aceita imagens https de endereços permitidos", () => {
    expect(allowedImage("https://cdn-images.dzcdn.net/images/artist/x/500x500.jpg")).toContain("dzcdn.net");
    expect(allowedImage("https://lastfm.freetls.fastly.net/i/u/300x300/a.png")).toContain("fastly");
    expect(allowedImage("https://lastfm-img.freetls.fastly.net/i/u/300x300/a.png")).toContain("lastfm-img");
    expect(allowedImage("http://cdn-images.dzcdn.net/a.jpg")).toBeNull();
    expect(allowedImage("https://169.254.169.254/latest")).toBeNull();
    expect(allowedImage("https://evil.com/dzcdn.net")).toBeNull();
  });

  it("confere opções e dados vindos da janela", () => {
    expect(parseShareOptions({ template: "top10", format: "paisagem", accent: "lima", category: "track" })).toMatchObject({ showPlays: true });
    expect(parseShareOptions({ template: "x", format: "story", accent: "lima", category: "artist" })).toBeNull();
    const parsed = parseShareData({ ...data(), rows: { artist: Array.from({ length: 30 }, () => ({ name: "a", plays: -3, imageUrl: "https://x.com/a.png" })) } });
    expect(parsed?.rows.artist).toHaveLength(10);
    expect(parsed?.rows.artist[0]).toMatchObject({ plays: 0, imageUrl: null });
    expect(parsed?.rows.track).toEqual([]);
  });
});
