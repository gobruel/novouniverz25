import { beforeAll, describe, expect, it } from "vitest";
import { authStateCookie, decodeAuthState, encodeAuthState, readCookie, safeBackPath } from "../auth-state";

beforeAll(() => {
  process.env.LASTFM_SHARED_SECRET ??= "segredo-de-teste";
});

const NOW = Date.UTC(2026, 10, 27, 12);

describe("pedido de autorização (cookie assinado)", () => {
  it("volta com a mesma pessoa e o mesmo caminho", () => {
    const value = encodeAuthState("u-1", "/cadastro?etapa=lastfm", NOW);
    expect(decodeAuthState(value, NOW + 60_000)).toMatchObject({ userId: "u-1", back: "/cadastro?etapa=lastfm" });
  });

  it("recusa cookie adulterado (outra pessoa no conteúdo)", () => {
    const [, sig] = encodeAuthState("u-1", "/dashboard", NOW).split(".");
    const forged = Buffer.from(JSON.stringify({ userId: "u-2", back: "/dashboard", exp: NOW / 1000 + 600 })).toString("base64url");
    expect(decodeAuthState(`${forged}.${sig}`, NOW)).toBeNull();
    expect(decodeAuthState("lixo", NOW)).toBeNull();
    expect(decodeAuthState(undefined, NOW)).toBeNull();
  });

  it("expira em 10 minutos", () => {
    const value = encodeAuthState("u-1", "/dashboard", NOW);
    expect(decodeAuthState(value, NOW + 9 * 60_000)).not.toBeNull();
    expect(decodeAuthState(value, NOW + 11 * 60_000)).toBeNull();
  });

  it.each(["https://outro.site", "//outro.site", "/\\outro.site", "dashboard", 42, undefined])("caminho de volta externo vira /dashboard: %s", (path) => {
    expect(safeBackPath(path)).toBe("/dashboard");
  });

  it("cookie só vai para /api/lastfm, HttpOnly e SameSite=Lax", () => {
    const cookie = authStateCookie("v", true);
    expect(cookie).toContain("Path=/api/lastfm");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Secure");
    const req = new Request("http://localhost/api/lastfm/callback", { headers: { cookie: "a=1; univer25_lastfm=abc.def" } });
    expect(readCookie(req, "univer25_lastfm")).toBe("abc.def");
  });
});
