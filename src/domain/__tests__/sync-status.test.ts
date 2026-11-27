import { describe, expect, it } from "vitest";
import { canRetryNow, retryAvailableAt, syncProgress } from "../sync-status";

describe("progresso da sincronização", () => {
  it("semana X de Y e a porcentagem (só 100 no fim)", () => {
    expect(syncProgress(3, 5)).toEqual({ done: 3, total: 5, percent: 60 });
    expect(syncProgress(98, 99)).toEqual({ done: 98, total: 99, percent: 98 });
    expect(syncProgress(99, 99)?.percent).toBe(100);
    expect(syncProgress(0, 0)).toBeNull();
    expect(syncProgress(7, 5)).toEqual({ done: 5, total: 5, percent: 100 });
  });
});

describe("Tentar novamente", () => {
  it("só 15 min depois da última tentativa", () => {
    const last = "2026-11-27T21:00:00-03:00";
    expect(retryAvailableAt(last)?.toISOString()).toBe("2026-11-28T00:15:00.000Z");
    expect(canRetryNow(last, new Date("2026-11-27T21:14:59-03:00"))).toBe(false);
    expect(canRetryNow(last, new Date("2026-11-27T21:15:00-03:00"))).toBe(true);
    expect(canRetryNow(undefined, new Date())).toBe(true);
  });
});
