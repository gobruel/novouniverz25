import { describe, expect, it } from "vitest";
import { groupsBlockingAccountDeletion, normalizeHandle, validateDisplayName, validateHandle } from "../profile-rules";
import { blockStatus, canViewProfile, friendMatch, friendStatus, matchLabel, sharedGroups } from "../social-rules";
import { addDays, compareMonth, monthCalendar, monthOf, shiftMonth, weekFromFriday, weekStartFor } from "../week-calendar";
import type { Category, Friendship, UserRankingEntry } from "../types";
import { group, member, ranking } from "./helpers";

const free = () => false;

describe("perfil: nome e @", () => {
  it("nome vazio ou longo demais é recusado", () => {
    expect(validateDisplayName("   ")).toBe("Digite um nome.");
    expect(validateDisplayName("a".repeat(41))).toMatch(/40/);
    expect(validateDisplayName("  Lia ")).toBeNull();
  });

  it("@ é normalizado (sem @, minúsculo, sem espaços)", () => {
    expect(normalizeHandle("  @@Lia.N ")).toBe("lia.n");
  });

  it("@ aceita só letras sem acento, números, ponto e sublinhado, de 3 a 20", () => {
    expect(validateHandle("ab", free)).toMatch(/3 a 20/);
    expect(validateHandle("a".repeat(21), free)).toMatch(/3 a 20/);
    expect(validateHandle("joão", free)).toMatch(/sem acento/);
    expect(validateHandle("com-hifen", free)).toMatch(/sem acento/);
    expect(validateHandle("@Lia_01.x", free)).toBeNull();
  });

  it("@ em uso é recusado (comparado já normalizado)", () => {
    expect(validateHandle("@LIA", (h) => h === "lia")).toBe("Esse @usuário já está em uso.");
  });
});

describe("perfil: excluir conta", () => {
  it("bloqueia só os grupos que a pessoa administra com outros membros", () => {
    const comOutros = group({ id: "g1" });
    const sozinha = group({ id: "g2", memberships: [member("a", { role: "admin" })] });
    const membro = group({ id: "g3", memberships: [member("c", { role: "admin" }), member("a")] });
    const outrosSaíram = group({ id: "g4", memberships: [member("a", { role: "admin" }), member("b", { leftAt: "2026-11-01T00:00:00-03:00" })] });
    expect(groupsBlockingAccountDeletion([comOutros, sozinha, membro, outrosSaíram], "a").map((g) => g.id)).toEqual(["g1"]);
  });
});

describe("amizade e visita", () => {
  const f = (requesterId: string, addresseeId: string, status: Friendship["status"]): Friendship => ({
    id: `${requesterId}-${addresseeId}`,
    requesterId,
    addresseeId,
    status,
    createdAt: "2026-11-01T00:00:00-03:00",
  });

  it("situação vista por quem olha", () => {
    const all = [f("a", "b", "pending"), f("c", "a", "accepted")];
    expect(friendStatus(all, "a", "a")).toBe("self");
    expect(friendStatus(all, "a", "b")).toBe("outgoing");
    expect(friendStatus(all, "b", "a")).toBe("incoming");
    expect(friendStatus(all, "a", "c")).toBe("friends");
    expect(friendStatus(all, "a", "d")).toBe("none");
  });

  it("grupos em comum contam só membros ativos", () => {
    const ativo = group({ id: "g1", memberships: [member("a"), member("b")] });
    const saiu = group({ id: "g2", memberships: [member("a"), member("b", { leftAt: "2026-11-01T00:00:00-03:00" })] });
    expect(sharedGroups([ativo, saiu], "a", "b").map((g) => g.id)).toEqual(["g1"]);
  });

  it("perfil completo: a própria pessoa, amigos ou quem divide grupo ativo", () => {
    const g = group({ memberships: [member("a"), member("b")] });
    expect(canViewProfile([], [], "a", "a")).toBe(true);
    expect(canViewProfile([g], [], "a", "b")).toBe(true);
    expect(canViewProfile([], [f("a", "c", "accepted")], "a", "c")).toBe(true);
    expect(canViewProfile([], [f("a", "c", "pending")], "a", "c")).toBe(false);
    expect(canViewProfile([g], [], "a", "z")).toBe(false);
  });

  it("bloqueio em qualquer direção tira o perfil completo, mesmo com grupo em comum", () => {
    const g = group({ memberships: [member("a"), member("b")] });
    expect(canViewProfile([g], [], "a", "b", { blocked: ["b"], blockedBy: [] })).toBe(false);
    expect(canViewProfile([g], [], "a", "b", { blocked: [], blockedBy: ["b"] })).toBe(false);
    expect(canViewProfile([g], [], "a", "a", { blocked: [], blockedBy: ["a"] })).toBe(true);
    expect(canViewProfile([g], [], "a", "b", { blocked: ["c"], blockedBy: [] })).toBe(true);
  });

  it("situação do bloqueio: o meu vale mais que o do outro", () => {
    expect(blockStatus({ blocked: [], blockedBy: [] }, "b")).toBe("none");
    expect(blockStatus({ blocked: ["b"], blockedBy: [] }, "b")).toBe("blocked");
    expect(blockStatus({ blocked: [], blockedBy: ["b"] }, "b")).toBe("blocked-by");
    expect(blockStatus({ blocked: ["b"], blockedBy: ["b"] }, "b")).toBe("blocked");
  });
});

describe("Match", () => {
  const tops = (ids: string[]): Record<Category, UserRankingEntry[]> => {
    const r = ranking(ids.map((id) => [id, 1]));
    return { artist: r, track: r, album: r };
  };
  const ids = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${i}`);

  it("plays em comum ÷ total de plays dos dois, média das categorias", () => {
    expect(friendMatch(tops(ids("x", 25)), tops(ids("x", 25)))).toBe(100);
    expect(friendMatch(tops(ids("x", 25)), tops(ids("y", 25)))).toBe(0);
    // Mesmos 5 itens dos dois lados: tudo em comum = 100% (antes dava 20%).
    expect(friendMatch(tops(ids("x", 5)), tops(ids("x", 5)))).toBe(100);
  });

  it("pesa pelos plays: muito do mesmo item puxa o Match para cima", () => {
    const one = (entries: [string, number][]): Record<Category, UserRankingEntry[]> => {
      const r = entries.map(([itemId, plays], i) => ({ itemId, position: i + 1, plays }));
      return { artist: r, track: r, album: r };
    };
    // A: x 90, y 10. B: x 50, z 50. Em comum: x → (90 + 50) ÷ (100 + 100) = 70%.
    expect(friendMatch(one([["x", 90], ["y", 10]]), one([["x", 50], ["z", 50]]))).toBe(70);
    // Sem plays em nenhum lado: 0.
    expect(friendMatch(one([]), one([]))).toBe(0);
  });

  it("frases por faixa", () => {
    expect(matchLabel(100)).toBe("Quase perfeito!");
    expect(matchLabel(70)).toBe("Quase perfeito!");
    expect(matchLabel(69)).toBe("Já é amizade sincera!");
    expect(matchLabel(30)).toBe("Boa sintonia");
    expect(matchLabel(15)).toBe("Tem coisa em comum");
    expect(matchLabel(0)).toBe("Gostos diferentes");
  });
});

describe("calendário de semanas", () => {
  it("a semana do chart começa na sexta", () => {
    expect(weekStartFor("2026-11-20")).toBe("2026-11-20"); // sexta
    expect(weekStartFor("2026-11-26")).toBe("2026-11-20"); // quinta
    expect(weekStartFor("2026-11-27")).toBe("2026-11-27"); // sexta seguinte
    expect(weekStartFor("2026-11-22")).toBe("2026-11-20"); // domingo
  });

  it("soma dias atravessando mês e ano", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("mês em linhas de domingo a sábado, cada dia com a sua semana do chart", () => {
    const rows = monthCalendar(2026, 11);
    expect(rows[0][0]).toEqual({ day: "2026-11-01", inMonth: true, chartWeekStart: "2026-10-30" });
    expect(rows.every((r) => r.length === 7)).toBe(true);
    const last = rows[rows.length - 1];
    expect(last[last.length - 1].day >= "2026-11-30").toBe(true);
    expect(last.some((d) => !d.inMonth)).toBe(true);
  });

  it("meses: ler, avançar e comparar", () => {
    expect(monthOf("2026-11-27")).toEqual({ year: 2026, month: 11 });
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
    expect(compareMonth({ year: 2026, month: 1 }, { year: 2025, month: 12 })).toBeGreaterThan(0);
  });

  it("semana em horário de Brasília, de sexta 00h a quinta 23h59", () => {
    expect(weekFromFriday("2026-11-20")).toEqual({ id: "w-2026-11-20", start: "2026-11-20T00:00:00-03:00", end: "2026-11-26T23:59:59-03:00" });
  });
});
