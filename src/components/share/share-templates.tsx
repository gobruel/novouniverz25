/**
 * Imagem de exportar: escolhe o modelo e monta o JSX para o next/og (Satori).
 * Modelos novos (Figma, 11/12/2026) em templates-semana.tsx; aqui ficam os antigos
 * "Perfil" e "Post" (design/exportar como imagem.png) até o Gabriel decidir se saem.
 */
import { SHARE_ACCENTS, SHARE_FORMATS, clip, movementLabel, playsLabel, postSentence, type ShareImageData, type ShareImageOptions } from "@/domain/share-image";
import type { Category } from "@/domain/types";
import { BG, Backdrop, MONO, MUTED, Mono, Logo, SURFACE, first, type Ctx } from "./share-parts";
import { Capas, Faixas, Resumo, Top10, Top5 } from "./templates-semana";

// ---------- Perfil (antigo) ----------
function Perfil(c: Ctx) {
  const { s, accent, d } = c;
  const pad = 64 * s;
  const tile = (cat: Category, label: string, big: boolean) => {
    const row = first(c, cat);
    return (
      <div style={{ position: "relative", display: "flex", flex: 1, borderRadius: 28 * s, overflow: "hidden", backgroundColor: SURFACE }}>
        <Backdrop row={row} fade="linear-gradient(180deg, rgba(15,0,35,0) 35%, rgba(15,0,35,0.92) 100%)" />
        <div style={{ position: "absolute", left: 32 * s, right: 32 * s, bottom: 28 * s, display: "flex", flexDirection: "column" }}>
          <Mono size={(big ? 26 : 22) * s} color={accent} style={{ fontWeight: 700 }}>
            {label}
          </Mono>
          <div style={{ display: "flex", fontSize: (big ? 92 : 50) * s, fontWeight: 800, color: "#fff", lineHeight: 1.05 }}>
            {clip(row?.name ?? "—", big ? 22 : 14)}
          </div>
          {big && row && c.o.showPlays ? <Mono size={24 * s} color={MUTED}>{playsLabel(row.plays)}</Mono> : null}
        </div>
      </div>
    );
  };
  const mine = d.kind === "personal" ? "Meu #1" : "#1";
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: pad, gap: 32 * s, backgroundImage: `linear-gradient(180deg, #2a0650 0%, ${BG} 55%)` }}>
      <Logo size={40 * s} accent={accent} />
      <div style={{ display: "flex", alignItems: "center", gap: 32 * s }}>
        {d.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={d.avatarUrl} width={190 * s} height={190 * s} alt="" style={{ borderRadius: 999, border: `${8 * s}px solid ${accent}`, objectFit: "cover" }} />
        ) : (
          <div style={{ display: "flex", width: 190 * s, height: 190 * s, borderRadius: 999, border: `${8 * s}px solid ${accent}`, backgroundImage: "linear-gradient(135deg,#ff3fa4,#7901c5)", alignItems: "center", justifyContent: "center", fontSize: 80 * s, fontWeight: 800, color: "#fff" }}>
            {d.title.slice(0, 1).toUpperCase()}
          </div>
        )}
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 84 * s, fontWeight: 800, color: "#fff", lineHeight: 1 }}>{clip(d.title, 16)}</div>
          <Mono size={28 * s} color={MUTED} style={{ textTransform: "none", marginTop: 10 * s }}>
            {[d.handle ? `@${d.handle}` : null, d.heading.toLowerCase()].filter(Boolean).join(" · ")}
          </Mono>
        </div>
      </div>
      <div style={{ display: "flex", flex: 1.6 }}>{tile("artist", `${mine} artista`, true)}</div>
      <div style={{ display: "flex", flex: 1, gap: 24 * s }}>
        {tile("track", "Música", false)}
        {tile("album", "Álbum", false)}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <Mono size={24 * s} color={MUTED}>{d.range}</Mono>
        <Mono size={24 * s} color={MUTED} style={{ textTransform: "none" }}>{c.site}</Mono>
      </div>
    </div>
  );
}

// ---------- Post (antigo) ----------
function Post(c: Ctx) {
  const { s, accent, d, o } = c;
  const ink = "#1b1027";
  const soft = "#6b6378";
  const rows = d.rows[o.category].slice(0, 5);
  const hero = rows[0];
  return (
    <div style={{ display: "flex", width: "100%", height: "100%", padding: 56 * s, backgroundImage: `linear-gradient(160deg, ${accent} 0%, #f3eefa 45%)` }}>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, backgroundColor: "#fff", borderRadius: 48 * s, padding: 56 * s, gap: 32 * s, boxShadow: "0 30px 60px rgba(15,0,35,.18)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 * s }}>
          <div style={{ display: "flex", flexDirection: "column", width: 104 * s, height: 104 * s, borderRadius: 999, backgroundColor: BG, alignItems: "center", justifyContent: "center", fontSize: 30 * s, fontWeight: 800, lineHeight: 1, color: "#fff" }}>
            <span>U</span>
            <span style={{ color: accent }}>25</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 40 * s, fontWeight: 800, color: ink }}>{`UNIVER25 · ${clip(d.title, 22)}`}</div>
            <div style={{ display: "flex", fontSize: 30 * s, color: soft }}>{[d.handle ? `@${d.handle}` : null, d.heading.toLowerCase()].filter(Boolean).join(" · ")}</div>
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 46 * s, color: ink, lineHeight: 1.35 }}>{postSentence(d, o.category)}</div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, borderRadius: 32 * s, border: `${2 * s}px solid #e7e1ee`, overflow: "hidden" }}>
          <div style={{ position: "relative", display: "flex", flex: 1, minHeight: 200 * s }}>
            <Backdrop row={hero} fade="linear-gradient(180deg, rgba(0,0,0,0) 60%, rgba(0,0,0,.25) 100%)" />
          </div>
          <div style={{ display: "flex", flexDirection: "column", padding: `${28 * s}px ${36 * s}px`, gap: 12 * s }}>
            {rows.map((r, i) => {
              const mv = movementLabel(r);
              return (
                <div key={i} style={{ display: "flex", fontFamily: MONO, fontSize: 30 * s, color: ink }}>
                  {`#${i + 1} `}
                  {mv ? <span style={{ color: r.movement === "down" ? "#c0262d" : r.movement === "new" || r.movement === "re-entry" ? "#b06a00" : "#1f8a45", marginRight: 10 * s }}>{`(${mv})`}</span> : null}
                  {`${clip(r.name, 26)}${o.showPlays ? ` — ${r.plays}` : ""}`}
                </div>
              );
            })}
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 28 * s, color: soft }}>{`${d.range} · ${c.site}`}</div>
      </div>
    </div>
  );
}

const RENDER = { resumo: Resumo, faixas: Faixas, capas: Capas, top10: Top10, top5: Top5, perfil: Perfil, post: Post } as const;

/** O JSX da imagem (largura e altura vêm do formato; `site` é o endereço do rodapé). */
export function renderShareImage(d: ShareImageData, o: ShareImageOptions, site: string) {
  const { width: W, height: H } = SHARE_FORMATS[o.format];
  const { color: accent, on } = SHARE_ACCENTS[o.accent];
  const s = Math.min(W, H) / 1080;
  const ctx: Ctx = { d, o, W, H, accent, on, s, site };
  return (
    <div style={{ display: "flex", width: W, height: H, fontFamily: "Geist", color: "#fff", backgroundColor: BG }}>{RENDER[o.template](ctx)}</div>
  );
}
