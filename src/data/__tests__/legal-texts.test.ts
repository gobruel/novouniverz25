import { describe, expect, it } from "vitest";
import { ACCOUNT_DELETION_DAYS, MIN_AGE, NOTIFICATIONS } from "@/domain/constants";
import { PRIVACY, TERMS } from "../legal-texts";

const text = (d: typeof TERMS) => d.sections.flatMap((s) => s.paragraphs).join("\n");

describe("Termos e Privacidade", () => {
  it("idade mínima de 18 anos nos dois textos", () => {
    expect(MIN_AGE).toBe(18);
    expect(text(TERMS)).toContain(`${MIN_AGE} anos ou mais`);
    expect(text(PRIVACY)).toContain(`${MIN_AGE} anos ou mais`);
  });
  it("cita os serviços que processam dados e que ficam fora do Brasil", () => {
    for (const n of ["Supabase", "Vercel", "Last.fm", "Deezer", "Spotify"]) expect(text(PRIVACY)).toContain(`${n}:`);
    expect(text(PRIVACY)).toContain("fora do Brasil");
  });
  it("prazos iguais às constantes", () => {
    expect(text(PRIVACY)).toContain(`em até ${ACCOUNT_DELETION_DAYS} dias`);
    expect(text(PRIVACY)).toContain(`${NOTIFICATIONS.retentionDays} dias`);
  });
  it("diz como exportar, apagar e que é teste", () => {
    expect(text(PRIVACY)).toMatch(/Baixar os seus dados/);
    expect(text(PRIVACY)).toMatch(/Apagar a conta/);
    expect(text(TERMS)).toMatch(/versão de teste/);
  });
});
