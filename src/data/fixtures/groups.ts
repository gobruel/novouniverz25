import type { Group, Membership } from "@/domain/types";
import { fillerUserIds } from "./users";

/**
 * Grupos principais da fixture (prioridades.md › Fixture inicial recomendada):
 * - Univerzais: iniciado, chart de 10, admin Gabriel. Theo entrou depois do
 *   início (conta a partir de 06/11). Rafa saiu. A conta removida saiu ao ser
 *   apagada. Lia não pertence (não membro).
 * - Madrugada: rascunho, chart de 25, admin Solange; Gabriel e Lia são membros
 *   comuns. Tem menos semanas que o outro grupo.
 *
 * Grupos auxiliares, só para os casos de entrada e de limite:
 * - Eurovision: rascunho com data inicial no futuro (espera o início), chart de 15.
 * - Lados B: iniciado, entradas fechadas.
 * - Coral: iniciado, lotado (20 membros).
 * Com eles, Solange participa de 5 grupos e está no limite.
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
      {
        userId: "u-removido",
        role: "member",
        joinedAt: "2026-10-11T13:00:00-03:00",
        leftAt: "2026-10-30T10:00:00-03:00",
      },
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

  // ---------- Auxiliares ----------
  {
    id: "g-eurovision",
    name: "Douze Points",
    tagline: "Ensaio geral para a final",
    slug: "douze-points",
    createdAt: "2026-11-21T20:00:00-03:00",
    startDate: "2026-12-04",
    chartSize: 15,
    policy: "next-full-week",
    status: "draft",
    entriesOpen: true,
    inviteCode: "DOUZ-12PT",
    memberships: [{ userId: "u-solange", role: "admin", joinedAt: "2026-11-21T20:00:00-03:00" }],
  },
  {
    id: "g-lados-b",
    name: "Lados B",
    tagline: "Só faixa escondida",
    slug: "lados-b",
    createdAt: "2026-11-14T15:00:00-03:00",
    startDate: "2026-11-20",
    chartSize: 10,
    policy: "next-full-week",
    status: "started",
    startedAt: "2026-11-15T12:00:00-03:00",
    entriesOpen: false,
    inviteCode: "LADO-B4B4",
    memberships: [
      { userId: "u-solange", role: "admin", joinedAt: "2026-11-14T15:00:00-03:00" },
      { userId: "u-theo", role: "member", joinedAt: "2026-11-14T18:00:00-03:00" },
    ],
  },
  {
    id: "g-coral",
    name: "Coral da Firma",
    tagline: "Vinte vozes, um chart",
    slug: "coral-da-firma",
    createdAt: "2026-11-12T09:00:00-03:00",
    startDate: "2026-11-20",
    chartSize: 25,
    policy: "next-full-week",
    status: "started",
    startedAt: "2026-11-13T09:00:00-03:00",
    entriesOpen: true,
    inviteCode: "CORA-2020",
    memberships: [
      { userId: "u-theo", role: "admin", joinedAt: "2026-11-12T09:00:00-03:00" },
      { userId: "u-solange", role: "member", joinedAt: "2026-11-12T09:30:00-03:00" },
      ...fillerUserIds.map<Membership>((userId, i) => ({
        userId,
        role: "member",
        joinedAt: `2026-11-12T${String(10 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}:00-03:00`,
      })),
    ],
  },
];
