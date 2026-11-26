import type { Group } from "@/domain/types";

/**
 * Dois grupos com permissões diferentes:
 * - Univerzais: iniciado, chart de 10, admin Gabriel. Theo entrou depois do
 *   início (conta a partir de 06/11). Rafa saiu. Lia não pertence (não membro).
 * - Madrugada: rascunho, chart de 25, admin Solange; Gabriel é membro comum.
 *   Tem menos semanas que o outro grupo.
 */
export const groups: Group[] = [
  {
    id: "g-univerzais",
    name: "Univerzais",
    tagline: "Tudo o que tocou nas calls",
    slug: "univerzais",
    createdAt: "2026-10-10T19:20:00-03:00",
    startDate: "2026-10-16",
    chartSize: 10,
    policy: "next-full-week",
    status: "started",
    startedAt: "2026-10-12T21:00:00-03:00",
    entriesOpen: true,
    inviteCode: "UNIV-7K2Q",
    memberships: [
      { userId: "u-gabriel", role: "admin", joinedAt: "2026-10-10T19:20:00-03:00" },
      { userId: "u-solange", role: "member", joinedAt: "2026-10-11T10:02:00-03:00" },
      {
        userId: "u-theo",
        role: "member",
        joinedAt: "2026-11-02T18:45:00-03:00",
        countsFromWeekId: "w-2026-11-06",
      },
      {
        userId: "u-rafa",
        role: "member",
        joinedAt: "2026-10-11T12:30:00-03:00",
        leftAt: "2026-11-08T09:00:00-03:00",
      },
      { userId: "u-removido", role: "member", joinedAt: "2026-10-11T13:00:00-03:00" },
    ],
  },
  {
    id: "g-madrugada",
    name: "Clube da Madrugada — ouvintes insones de discos esquecidos e lados B",
    slug: "madrugada",
    createdAt: "2026-11-01T01:10:00-03:00",
    startDate: "2026-10-30",
    chartSize: 25,
    policy: "next-full-week",
    status: "draft",
    entriesOpen: true,
    inviteCode: "MADR-3XP9",
    memberships: [
      { userId: "u-solange", role: "admin", joinedAt: "2026-11-01T01:10:00-03:00" },
      { userId: "u-gabriel", role: "member", joinedAt: "2026-11-02T22:15:00-03:00" },
      { userId: "u-lia", role: "member", joinedAt: "2026-11-03T08:00:00-03:00" },
    ],
  },
];
