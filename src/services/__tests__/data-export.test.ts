import { describe, expect, it } from "vitest";
import { exportFilename } from "../data-export";

describe("exportação dos dados", () => {
  it("nome do arquivo com o @ e a data, sem caracteres estranhos", () => {
    const now = new Date("2026-11-28T15:00:00Z");
    expect(exportFilename("ana.ouve", now)).toBe("univer25-dados-ana.ouve-2026-11-28.json");
    expect(exportFilename("a/b?c", now)).toBe("univer25-dados-abc-2026-11-28.json");
    expect(exportFilename("", now)).toBe("univer25-dados-perfil-2026-11-28.json");
  });
});
