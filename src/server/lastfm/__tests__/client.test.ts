import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { fakeClient } from "./fake-lastfm";

describe("cliente do Last.fm", () => {
  it("assina com os parâmetros em ordem alfabética + segredo (sem format)", () => {
    const { client } = fakeClient(() => ({ body: {} }));
    const expected = createHash("md5").update("api_keychavemethodauth.getSessiontokenabcsegredo").digest("hex");
    expect(client.sign({ method: "auth.getSession", token: "abc", api_key: "chave", format: "json" })).toBe(expected);
  });

  it("chamada assinada leva api_sig; sem assinar, não", async () => {
    const f = fakeClient(() => ({ body: { ok: 1 } }));
    await f.client.call("auth.getSession", { token: "abc" }, true);
    await f.client.call("user.getInfo", { user: "x" });
    expect(f.calls[0].get("api_sig")).toMatch(/^[0-9a-f]{32}$/);
    expect(f.calls[1].has("api_sig")).toBe(false);
    expect(f.calls[1].get("format")).toBe("json");
  });

  it("ritmo constante: 2 por segundo (uma chamada a cada 500 ms)", async () => {
    const f = fakeClient(() => ({ body: { ok: 1 } }));
    for (let i = 0; i < 4; i++) await f.client.call("user.getInfo", { user: "x" });
    expect(f.sleeps).toEqual([500, 500, 500]);
  });

  it.each([
    ["17", "permanent"], // perfil privado
    ["6", "permanent"], // não existe
    ["9", "permanent"], // autorização revogada
    ["11", "temporary"], // serviço fora do ar
    ["16", "temporary"],
    ["8", "temporary"],
    ["26", "temporary"], // chave suspensa: problema nosso, não da pessoa
  ])("erro %s é %s", async (code, kind) => {
    const f = fakeClient(() => ({ body: { error: Number(code), message: "x" } }));
    const r = await f.client.call("user.getRecentTracks", { user: "x" });
    expect(r).toMatchObject({ ok: false, error: { code, kind } });
  });

  it("falha de rede e HTTP 503 são temporárias", async () => {
    const net = fakeClient(() => new Error("ECONNRESET"));
    expect(await net.client.call("user.getInfo")).toMatchObject({ ok: false, error: { kind: "temporary", code: "rede" } });
    const http = fakeClient(() => ({ status: 503, body: null }));
    expect(await http.client.call("user.getInfo")).toMatchObject({ ok: false, error: { kind: "temporary", code: "http503" } });
  });

  it("erro 29: pausa tudo por 1 min, depois 2, 4, 8 (e fica em 8); um sucesso volta ao começo", async () => {
    let limited = true;
    const f = fakeClient(() => (limited ? { body: { error: 29, message: "Rate limit" } } : { body: { ok: 1 } }));
    const pauseOf = async () => {
      const t = f.now();
      const r = await f.client.call("user.getInfo");
      if (r.ok) throw new Error("devia falhar");
      return Math.round((r.error.retryAfter!.getTime() - t) / 60_000);
    };
    expect(await pauseOf()).toBe(1);
    // Durante a pausa, nenhuma chamada sai.
    const before = f.calls.length;
    expect(await f.client.call("user.getInfo")).toMatchObject({ ok: false, error: { code: "29" } });
    expect(f.calls.length).toBe(before);
    const steps = [];
    for (let i = 0; i < 4; i++) {
      f.advance(10 * 60_000);
      steps.push(await pauseOf());
    }
    expect(steps).toEqual([2, 4, 8, 8]);
    f.advance(10 * 60_000);
    limited = false;
    expect((await f.client.call("user.getInfo")).ok).toBe(true);
    limited = true;
    expect(await pauseOf()).toBe(1);
  });

  it("erro 33 (Pro Required): pausa de 6 h e nenhuma chamada sai nesse tempo", async () => {
    const f = fakeClient(() => ({ body: { error: 33, message: "Pro Required" } }));
    const t = f.now();
    const r = await f.client.call("user.getInfo");
    if (r.ok) throw new Error("devia falhar");
    expect(r.error).toMatchObject({ kind: "temporary", code: "33" });
    expect(Math.round((r.error.retryAfter!.getTime() - t) / 60_000)).toBe(360);
    const before = f.calls.length;
    expect((await f.client.call("user.getInfo")).ok).toBe(false);
    expect(f.calls.length).toBe(before);
  });

  it("URL de autorização leva a chave e o retorno", () => {
    const { client } = fakeClient(() => ({ body: {} }));
    const url = new URL(client.authorizeUrl("http://localhost:3000/api/lastfm/retorno"));
    expect(url.origin + url.pathname).toBe("https://www.last.fm/api/auth/");
    expect(url.searchParams.get("api_key")).toBe("chave");
    expect(url.searchParams.get("cb")).toBe("http://localhost:3000/api/lastfm/retorno");
  });
});
