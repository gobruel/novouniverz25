import { describe, expect, it } from "vitest";
import { notificationHref } from "../notification-rules";
import { canDelete, canEdit, parseSpotifyUrl, splitMentions, toggleReaction, validateText } from "../feed-rules";

const ORDER = ["🔥", "🏆", "😂"];

describe("feed", () => {
  it("texto vazio ou acima do limite", () => {
    expect(validateText("   ", 280)).toBe("empty");
    expect(validateText("a".repeat(281), 280)).toBe("too-long");
    expect(validateText(`  ${"a".repeat(280)}  `, 280)).toBeNull();
  });

  it("só links do open.spotify.com, limpos", () => {
    expect(parseSpotifyUrl("https://open.spotify.com/intl-pt/track/4uLU6hMCjMI75M1A2tKUQC?si=x")).toEqual({
      kind: "track",
      id: "4uLU6hMCjMI75M1A2tKUQC",
      url: "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC",
    });
    expect(parseSpotifyUrl("https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M")?.kind).toBe("playlist");
    for (const bad of ["http://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC", "https://open.spotify.com.evil.com/track/4uLU6hMCjMI75M1A2tKUQC", "https://open.spotify.com/user/abcdefghijkl", "spotify:track:4uLU6hMCjMI75M1A2tKUQC"]) {
      expect(parseSpotifyUrl(bad)).toBeNull();
    }
  });

  it("separa as @menções do texto", () => {
    expect(splitMentions("oi @Ana.Ouve, olha")).toEqual([{ text: "oi " }, { text: "@Ana.Ouve", handle: "ana.ouve" }, { text: ", olha" }]);
    expect(splitMentions("sem menção")).toEqual([{ text: "sem menção" }]);
  });

  it("o autor edita; o autor ou o administrador apagam", () => {
    expect(canEdit("a", "a")).toBe(true);
    expect(canEdit("b", "a")).toBe(false);
    expect(canDelete("b", "a", true)).toBe(true);
    expect(canDelete("b", "a", false)).toBe(false);
  });

  it("clicar na reação liga, desliga e mantém a ordem da lista", () => {
    let list = toggleReaction([], "😂", ORDER);
    list = toggleReaction(list, "🔥", ORDER);
    expect(list).toEqual([
      { emoji: "🔥", count: 1, mine: true },
      { emoji: "😂", count: 1, mine: true },
    ]);
    expect(toggleReaction(list, "🔥", ORDER)).toEqual([{ emoji: "😂", count: 1, mine: true }]);
    expect(toggleReaction([{ emoji: "🏆", count: 2, mine: false }], "🏆", ORDER)).toEqual([{ emoji: "🏆", count: 3, mine: true }]);
  });
});

describe("aviso de @menção", () => {
  const base = {
    id: "n1", createdAt: "2026-11-28T12:00:00Z", readAt: null, actor: null,
    group: { id: "g1", slug: "univerzais", name: "Univerzais" },
  } as const;
  it("comentário leva à semana e categoria do item; post leva ao Feed", () => {
    expect(notificationHref({ ...base, kind: "mention", week: "2026-11-20", mention: { on: "comment", category: "track", itemName: "Postura" } })).toBe(
      "/grupo/univerzais?semana=w-2026-11-20&categoria=musica",
    );
    expect(notificationHref({ ...base, kind: "mention", week: null, mention: { on: "post" } })).toBe("/grupo/univerzais?aba=feed");
    expect(notificationHref({ ...base, kind: "special-chart", week: "2026-11-20", period: "mensal-2026-11" })).toBe("/grupo/univerzais?especial=mensal-2026-11");
  });
});
