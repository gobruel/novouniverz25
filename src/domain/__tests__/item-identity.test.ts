import { describe, expect, it } from "vitest";
import { buildItemIndex, itemKey, learnIdentifiers, mainArtistName, nameKey, normalizeName, resolveItemId } from "../item-identity";
import type { MusicItem } from "../types";

describe("nome normalizado", () => {
  it("minúsculas, sem acento das letras latinas, sem pontuação", () => {
    expect(normalizeName("ROSALÍA")).toBe("rosalia");
    expect(normalizeName("TEXAS HOLD 'EM")).toBe("texas hold em");
    expect(normalizeName("yes, and?")).toBe("yes and");
    expect(normalizeName("Björk")).toBe("bjork");
  });

  it("mantém alfabetos não latinos", () => {
    expect(normalizeName("宇多田ヒカル")).toBe("宇多田ヒカル");
    expect(normalizeName("아이유")).toBe("아이유");
  });

  it("nome vazio depois de normalizar usa o original", () => {
    expect(nameKey("!!!")).toBe("!!!");
  });

  it("músicas e álbuns usam artista + título; artistas, só o nome", () => {
    expect(itemKey("track", "Intro", "Abba")).not.toBe(itemKey("track", "Intro", "Zara"));
    expect(itemKey("artist", "Madonna")).toBe("madonna");
  });
});

describe("resolver o item", () => {
  const items: MusicItem[] = [
    { id: "al-cowboy", category: "album", name: "Cowboy Carter", artistName: "Beyoncé" },
    { id: "a-madonna", category: "artist", name: "Madonna", mbid: "mbid-madonna" },
    { id: "t-360", category: "track", name: "360", artistName: "Charli xcx" },
    { id: "t-360-remix", category: "track", name: "360 (feat. Robyn & Yung Lean)", artistName: "Charli xcx" },
  ];
  const index = () =>
    buildItemIndex(items, [{ category: "album", normalizedName: "act ii cowboy carter", normalizedArtist: "beyonce", itemId: "al-cowboy" }]);

  it("mesmo item com grafia diferente é unido pela normalização", () => {
    expect(resolveItemId({ category: "album", name: "COWBOY CARTER", artistName: "BEYONCE" }, index())).toBe("al-cowboy");
  });

  it("alias une nomes que a normalização não une", () => {
    expect(resolveItemId({ category: "album", name: "Act II: Cowboy Carter", artistName: "Beyoncé" }, index())).toBe("al-cowboy");
  });

  it("MBID tem prioridade sobre o nome", () => {
    expect(resolveItemId({ category: "artist", name: "Madonna (renomeada)", mbid: "mbid-madonna" }, index())).toBe("a-madonna");
  });

  it("MBID ainda desconhecido com a grafia de um item guardado: é o mesmo item (o histórico não se divide)", () => {
    expect(resolveItemId({ category: "track", name: "360", artistName: "Charli xcx", mbid: "mbid-novo" }, index())).toBe("t-360");
  });

  it("item guardado com MBID também é reconhecido pela grafia, se o Last.fm deixar de mandar o MBID", () => {
    expect(resolveItemId({ category: "artist", name: "MADONNA" }, index())).toBe("a-madonna");
  });

  it("aprende o MBID novo: depois, ele reconhece o item mesmo com o nome mudado", () => {
    const idx = index();
    const raw = { category: "track" as const, name: "360", artistName: "Charli xcx", mbid: "mbid-360" };
    expect(learnIdentifiers(idx, raw, "t-360")).toEqual({ mbidLink: { category: "track", mbid: "mbid-360", itemId: "t-360" } });
    expect(resolveItemId({ category: "track", name: "3 6 0 (Album Version)", artistName: "Charli XCX", mbid: "mbid-360" }, idx)).toBe("t-360");
  });

  it("aprende a grafia nova reconhecida pelo MBID: vira alias, e a grafia sozinha passa a reconhecer o item", () => {
    const idx = index();
    const raw = { category: "artist" as const, name: "Madonna Louise Ciccone", mbid: "mbid-madonna" };
    expect(resolveItemId(raw, idx)).toBe("a-madonna");
    expect(learnIdentifiers(idx, raw, "a-madonna")).toEqual({
      alias: { category: "artist", normalizedName: "madonna louise ciccone", itemId: "a-madonna" },
    });
    expect(resolveItemId({ category: "artist", name: "madonna louise ciccone" }, idx)).toBe("a-madonna");
  });

  it("MBID conhecido vence a grafia de outro item", () => {
    const idx = index();
    learnIdentifiers(idx, { category: "track", name: "360", artistName: "Charli xcx", mbid: "mbid-remix" }, "t-360-remix");
    expect(resolveItemId({ category: "track", name: "360", artistName: "Charli xcx", mbid: "mbid-remix" }, idx)).toBe("t-360-remix");
  });

  it("remix e feat são itens distintos", () => {
    expect(resolveItemId({ category: "track", name: "360 (feat. Robyn & Yung Lean)", artistName: "Charli xcx" }, index())).toBe("t-360-remix");
    expect(resolveItemId({ category: "track", name: "360 (Remix)", artistName: "Charli xcx" }, index())).toBeNull();
  });

  it("nomes apenas parecidos não são unidos", () => {
    expect(resolveItemId({ category: "album", name: "Cowboy Carters", artistName: "Beyoncé" }, index())).toBeNull();
  });

  it("mesmo título de outro artista é outro item", () => {
    expect(resolveItemId({ category: "track", name: "360", artistName: "Outra Pessoa" }, index())).toBeNull();
  });

  it("item novo: guarda a primeira grafia e é reconhecido nas próximas aparições", () => {
    const idx = index();
    const raw = { category: "track" as const, name: "Intro", artistName: "Zara" };
    expect(resolveItemId(raw, idx)).toBeNull();
    learnIdentifiers(idx, raw, "t-novo");
    expect(resolveItemId({ category: "track", name: "INTRO!", artistName: "zara" }, idx)).toBe("t-novo");
  });
});

describe("artista principal (artistas combinados, 27/11/2026)", () => {
  it.each([
    ["Nubiyan Twist featuring Eniola", "Nubiyan Twist"],
    ["Anitta feat. Cardi B", "Anitta"],
    ["Anitta Feat Cardi B", "Anitta"],
    ["Drake ft. Rihanna", "Drake"],
    ["Drake ft Rihanna", "Drake"],
    ["Ludmilla part. Gloria Groove", "Ludmilla"],
    ["Marília Mendonça participação Maiara & Maraisa", "Marília Mendonça"],
    ["Calvin Harris (feat. Dua Lipa)", "Calvin Harris"],
    ["Kelis [Remix]", "Kelis"],
    ["Kelis (Calvin Harris Remix)", "Kelis"],
  ])("%s → %s", (raw, main) => {
    expect(mainArtistName(raw)).toBe(main);
  });

  it.each([
    "Simon & Garfunkel",
    "Earth, Wind & Fire",
    "Tyler, The Creator",
    "Aesop Rock X Blockhead",
    "Chitãozinho e Xororó",
    "Florence + The Machine",
    "Feather & Bone", // "feat" dentro de outra palavra
    "Lift Yourself", // "ft" dentro de outra palavra
    "FT Island", // marcador no começo não corta
    "Sufjan Stevens (Live)",
  ])("%s não muda", (name) => {
    expect(mainArtistName(name)).toBe(name);
  });
});
