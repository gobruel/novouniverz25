import { describe, expect, it } from "vitest";
import { faq, tutorials } from "../support";

describe("suporte", () => {
  it("tutoriais curtos, em passos, com ids únicos", () => {
    expect(tutorials.length).toBeGreaterThanOrEqual(5);
    expect(new Set(tutorials.map((t) => t.id)).size).toBe(tutorials.length);
    for (const t of tutorials) {
      expect(t.steps.length).toBeGreaterThanOrEqual(3);
      expect(t.steps.length).toBeLessThanOrEqual(6);
      expect(t.intro.length).toBeGreaterThan(0);
    }
  });

  it("FAQ e tutoriais não falam de coisas que não existem no produto", () => {
    const all = JSON.stringify([faq, tutorials]).toLowerCase();
    expect(all).not.toMatch(/squad|spotify sync/);
  });
});
