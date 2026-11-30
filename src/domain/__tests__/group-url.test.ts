import { describe, expect, it } from "vitest";
import { findWeekIndex, shareLinkText } from "@/components/group/group-url";

describe("Link compartilhado do grupo", () => {
  const weeks = [{ id: "w-2026-10-23" }, { id: "w-2026-10-30" }, { id: "w-2026-11-06" }];

  it("?semana= aceita o número da semana ou o ID", () => {
    expect(findWeekIndex(weeks, "2")).toBe(1);
    expect(findWeekIndex(weeks, "w-2026-11-06")).toBe(2);
    expect(findWeekIndex(weeks, "9")).toBe(-1);
    expect(findWeekIndex(weeks, "0")).toBe(-1);
    expect(findWeekIndex(weeks, null)).toBe(-1);
  });

  it("título da prévia pela semana, sem o nome do grupo", () => {
    expect(shareLinkText("5", null).title).toBe("Semana #5 · UNIVER25");
    expect(shareLinkText(null, "mensal-2026-11").title).toBe("Chart especial · UNIVER25");
    expect(shareLinkText(null, null).title).toBe("Grupo · UNIVER25");
  });
});
