import { describe, expect, it } from "vitest";
import { currentWeekEnd, timeUntil } from "../week-closing";

describe("Próximo chart (contagem até o fim da semana)", () => {
  it("aponta para a sexta 00h de Brasília seguinte", () => {
    // Quarta, 26/11/2026, 15h em Brasília (18h UTC).
    const end = currentWeekEnd(new Date("2026-11-26T18:00:00Z"));
    expect(end.toISOString()).toBe("2026-11-27T03:00:00.000Z");
  });

  it("na própria sexta 00h já conta a semana seguinte", () => {
    const end = currentWeekEnd(new Date("2026-11-27T03:00:00Z"));
    expect(end.toISOString()).toBe("2026-12-04T03:00:00.000Z");
  });

  it("quinta 23h59 em Brasília ainda é a mesma semana", () => {
    const end = currentWeekEnd(new Date("2026-11-27T02:59:00Z"));
    expect(end.toISOString()).toBe("2026-11-27T03:00:00.000Z");
  });

  it("quebra o tempo em dias, horas, minutos e segundos e nunca fica negativo", () => {
    const now = new Date("2026-11-24T00:00:00Z");
    expect(timeUntil(new Date("2026-11-26T05:03:41Z"), now)).toEqual({ days: 2, hours: 5, minutes: 3, seconds: 41 });
    expect(timeUntil(new Date("2026-11-23T00:00:00Z"), now)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  });
});
