/** Montagem de dados pequenos para os testes do motor. */
import type { Group, Membership, MusicItem, UserRankingEntry, Week } from "../types";

/** Semana fechada a partir da sexta, "AAAA-MM-DD". */
export function week(friday: string): Week {
  const [y, m, d] = friday.split("-").map(Number);
  const thursday = new Date(Date.UTC(y, m - 1, d + 6)).toISOString().slice(0, 10);
  return { id: `w-${friday}`, start: `${friday}T00:00:00-03:00`, end: `${thursday}T23:59:59-03:00` };
}

export const W = [week("2026-10-16"), week("2026-10-23"), week("2026-10-30"), week("2026-11-06"), week("2026-11-13")];

/** Ranking individual a partir de [itemId, plays] na ordem das posições. */
export function ranking(rows: [string, number][]): UserRankingEntry[] {
  return rows.map(([itemId, plays], i) => ({ itemId, plays, position: i + 1 }));
}

export function member(userId: string, extra: Partial<Membership> = {}): Membership {
  return { userId, role: "member", joinedAt: "2026-10-10T10:00:00-03:00", ...extra };
}

export function group(extra: Partial<Group> = {}): Group {
  return {
    id: "g-teste",
    name: "Teste",
    slug: "teste",
    createdAt: "2026-10-10T10:00:00-03:00",
    startDate: "2026-10-16",
    chartSize: 10,
    policy: "next-full-week",
    status: "started",
    startedAt: "2026-10-12T10:00:00-03:00",
    entriesOpen: true,
    inviteCode: "TEST-0001",
    memberships: [member("a", { role: "admin" }), member("b")],
    ...extra,
  };
}

/** Nomes para o desempate alfabético: o próprio ID, se não houver outro. */
export function namesFrom(items: Partial<MusicItem>[] = []) {
  return (id: string) => {
    const found = items.find((i) => i.id === id);
    return { name: found?.name ?? id, artistName: found?.artistName };
  };
}
