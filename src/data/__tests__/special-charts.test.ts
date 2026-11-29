import { describe, expect, it } from "vitest";
import { specialMonthsPreview } from "../special-charts";

describe("Chart especial Mensal (prévia)", () => {
  it("lista os meses do início do grupo até hoje, com a primeira sexta e a quinta que fecha o mês", () => {
    const months = specialMonthsPreview("2026-10-23", new Date("2026-11-29T12:00:00Z"));
    expect(months.map((m) => [m.label, m.year, m.from, m.to])).toEqual([
      ["Outubro", "2026", "02/10/2026", "05/11/2026"],
      ["Novembro", "2026", "06/11/2026", "03/12/2026"],
    ]);
  });
});
