import { describe, expect, it } from "vitest";
import { notificationHref, timeAgo, unreadCount, type AppNotification } from "../notification-rules";

const base: AppNotification = { id: "n1", kind: "friend-request", createdAt: "2026-11-28T12:00:00Z", readAt: null, week: null, actor: null, group: null };
const actor = { id: "u1", handle: "ana.ouve", displayName: "Ana", avatarColor: "#000", avatarUrl: null };

describe("notificações", () => {
  it("conta as não lidas", () => {
    expect(unreadCount([base, { ...base, id: "n2", readAt: "2026-11-28T13:00:00Z" }, { ...base, id: "n3" }])).toBe(2);
    expect(unreadCount([])).toBe(0);
  });

  it("leva cada aviso ao lugar certo", () => {
    expect(notificationHref(base)).toBe("/perfil?aba=amigos");
    expect(notificationHref({ ...base, kind: "friend-accepted", actor })).toBe("/perfil/ana.ouve");
    expect(notificationHref({ ...base, kind: "friend-accepted" })).toBe("/perfil?aba=amigos");
    const group = { id: "g", slug: "univerzais", name: "Univerzais" };
    expect(notificationHref({ ...base, kind: "chart-closed", group, week: "2026-11-20" })).toBe("/grupo/univerzais?semana=w-2026-11-20");
    expect(notificationHref({ ...base, kind: "chart-closed", group: null, week: "2026-11-20" })).toBeNull();
  });

  it("tempo relativo", () => {
    const now = new Date("2026-11-28T12:00:00Z");
    expect(timeAgo("2026-11-28T11:59:40Z", now)).toBe("agora");
    expect(timeAgo("2026-11-28T11:55:00Z", now)).toBe("há 5 min");
    expect(timeAgo("2026-11-28T09:00:00Z", now)).toBe("há 3 h");
    expect(timeAgo("2026-11-27T11:00:00Z", now)).toBe("há 1 dia");
    expect(timeAgo("2026-11-25T12:00:00Z", now)).toBe("há 3 dias");
    expect(timeAgo("2026-11-28T12:05:00Z", now)).toBe("agora");
  });
});
