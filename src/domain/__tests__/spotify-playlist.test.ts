import { describe, expect, it } from "vitest";
import {
  groupWeekNumber,
  joinNames,
  personalPlaylistDescription,
  personalPlaylistTitle,
  pickTrack,
  playlistDescription,
  specialPlaylistDescription,
  specialPlaylistTitle,
  SPOTIFY_DESCRIPTION_MAX,
  trackSearchQuery,
} from "../spotify-playlist";

describe("playlist do grupo no Spotify", () => {
  it("numera a semana a partir do início do grupo", () => {
    expect(groupWeekNumber("2026-10-30", "2026-10-30")).toBe(1);
    expect(groupWeekNumber("2026-10-30", "2026-11-27")).toBe(5);
  });

  it("junta os nomes com vírgula e 'e'", () => {
    expect(joinNames([])).toBe("");
    expect(joinNames(["Ana"])).toBe("Ana");
    expect(joinNames(["Ana", "Bia"])).toBe("Ana e Bia");
    expect(joinNames(["Ana", "Bia", "Gabriel"])).toBe("Ana, Bia e Gabriel");
  });

  it("monta a descrição com semana, período e membros", () => {
    expect(playlistDescription({ weekNumber: 5, weekId: "2026-11-27", chartSize: 10, memberNames: ["Ana", "Bia", "Gabriel"] })).toBe(
      "Semana 5 / 27/11 – 03/12/26 / O top 10 de Ana, Bia e Gabriel",
    );
    expect(playlistDescription({ weekNumber: 9, weekId: "2026-12-25", chartSize: 25, memberNames: [] })).toBe("Semana 9 / 25/12 – 31/12/26 / O top 25");
  });

  it("corta a descrição no limite do Spotify", () => {
    const names = Array.from({ length: 60 }, (_, i) => `Pessoa ${i}`);
    const text = playlistDescription({ weekNumber: 1, weekId: "2026-11-27", chartSize: 25, memberNames: names });
    expect(text.length).toBe(SPOTIFY_DESCRIPTION_MAX);
    expect(text.endsWith("…")).toBe(true);
  });

  it("descreve as playlists do perfil e do especial", () => {
    expect(personalPlaylistTitle(5, "ana", 25)).toBe("#5 · @ana — TOP 25");
    expect(personalPlaylistDescription("2026-11-27", 25, "ana")).toBe("O TOP 25 semanal com as músicas mais ouvidas por @ana no UNIVER25 — 27/nov a 03/dez.");
    expect(personalPlaylistDescription("2026-12-25", 25, "ana")).toBe("O TOP 25 semanal com as músicas mais ouvidas por @ana no UNIVER25 — 25/dez a 31/dez.");
    expect(specialPlaylistTitle("Univerzais", "Novembro 2026")).toBe("Univerzais – Novembro 2026");
    expect(specialPlaylistDescription("01/11 – 30/11/26", 10, ["Ana", "Bia"])).toBe("01/11 – 30/11/26 / O top 10 de Ana e Bia");
  });

  it("busca com o artista principal e sem aspas", () => {
    expect(trackSearchQuery('Song "Live"', "Ana feat. Bia")).toBe("track:Song Live artist:Ana");
    expect(trackSearchQuery("Song", null)).toBe("track:Song");
  });

  it("só aceita resultado do mesmo artista e prefere o mesmo nome", () => {
    const c = [
      { uri: "a", name: "Outra", artists: ["Beyoncé"] },
      { uri: "b", name: "Halo", artists: ["Beyonce"] },
      { uri: "c", name: "Halo", artists: ["Cover Band"] },
    ];
    expect(pickTrack(c, "Halo", "Beyoncé")).toBe("b");
    expect(pickTrack(c, "Nada", "Beyoncé")).toBe("a");
    expect(pickTrack(c, "Halo", "Ninguém")).toBeNull();
  });
});
