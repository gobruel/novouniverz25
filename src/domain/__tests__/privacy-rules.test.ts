import { describe, expect, it } from "vitest";
import { notificationHref, type AppNotification } from "../notification-rules";
import { canInviteToGroup, canSendFriendRequest, DEFAULT_PRIVACY, normalizeHandle, privacyOrDefault, showInSuggestions } from "../privacy-rules";

describe("privacidade do perfil", () => {
  it("padrão: Top 1 desligado, pedidos e convites de todos, aparece nas sugestões", () => {
    expect(privacyOrDefault(undefined)).toEqual({ showTopInPreview: false, friendRequests: "everyone", inSuggestions: true, groupInvites: "everyone" });
    expect(privacyOrDefault({ inSuggestions: false })).toEqual({ ...DEFAULT_PRIVACY, inSuggestions: false });
  });

  it("pedido de amizade: 'só quem divide um grupo' barra quem não divide", () => {
    expect(canSendFriendRequest(undefined, false)).toBe(true);
    expect(canSendFriendRequest({ friendRequests: "shared-groups" }, false)).toBe(false);
    expect(canSendFriendRequest({ friendRequests: "shared-groups" }, true)).toBe(true);
  });

  it("convite para grupo: 'só amigos' barra quem não é amigo", () => {
    expect(canInviteToGroup(undefined, false)).toBe(true);
    expect(canInviteToGroup({ groupInvites: "friends" }, false)).toBe(false);
    expect(canInviteToGroup({ groupInvites: "friends" }, true)).toBe(true);
  });

  it("sugestões respeitam o interruptor", () => {
    expect(showInSuggestions(undefined)).toBe(true);
    expect(showInSuggestions({ inSuggestions: false })).toBe(false);
  });

  it("o @ digitado vira o formato do banco", () => {
    expect(normalizeHandle("  @@Ana.Ouve ")).toBe("ana.ouve");
  });

  it("aviso de convite não leva a uma página (responde no próprio aviso)", () => {
    const n: AppNotification = {
      id: "n1", kind: "group-invite", createdAt: "2026-11-28T12:00:00Z", readAt: null, week: null, actor: null,
      group: { id: "g1", slug: "univerzais", name: "Univerzais" }, invitation: { id: "i1", expiresAt: "2026-12-05T12:00:00Z", block: null },
    };
    expect(notificationHref(n)).toBeNull();
  });
});
