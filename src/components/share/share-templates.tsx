/**
 * Os 6 modelos da imagem de exportar (design/exportar como imagem.png), em JSX
 * para o next/og (Satori): só flex, estilos inline, sem hooks.
 * Toda medida parte de `W` × `H` (o formato escolhido).
 */
import type { CSSProperties, ReactNode } from "react";
import {
  CATEGORY_LABEL,
  SHARE_ACCENTS,
  SHARE_FORMATS,
  clip,
  movementLabel,
  playsLabel,
  postSentence,
  type ShareImageData,
  type ShareImageOptions,
  type ShareRow,
} from "@/domain/share-image";
import type { Category } from "@/domain/types";

const BG = "#0f0023";
const SURFACE = "#20013c";
const MUTED = "rgba(255,255,255,0.62)";
const MONO = "Geist Mono";
const CATS: Category[] = ["artist", "track", "album"];

interface Ctx {
  d: ShareImageData;
  o: ShareImageOptions;
  W: number;
  H: number;
  accent: string;
  on: string;
  /** Escala: 1 na largura 1080 (paisagem usa a altura). */
  s: number;
}

/** Degradê do item sem capa (a cor sai do nome, sempre a mesma para o mesmo item). */
function fallbackGradient(seed: string) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return `linear-gradient(135deg, hsl(${h},70%,45%), hsl(${(h + 40) % 360},60%,18%))`;
}

function Cover({ row, size, radius, style }: { row?: ShareRow; size: number; radius: number; style?: CSSProperties }) {
  const base: CSSProperties = { width: size, height: size, borderRadius: radius, flexShrink: 0, ...style };
  if (row?.imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={row.imageUrl} width={size} height={size} alt="" style={{ ...base, objectFit: "cover" }} />;
  }
  return <div style={{ ...base, display: "flex", backgroundImage: fallbackGradient(row?.name ?? "u25") }} />;
}

/** Foto que preenche o bloco inteiro, com o degradê escuro por cima. */
function Backdrop({ row, fade, opacity = 1 }: { row?: ShareRow; fade: string; opacity?: number }) {
  // Satori não estica filhos "absolute" pelos quatro lados: a camada é um flex que ocupa o bloco.
  const fill: CSSProperties = { position: "absolute", top: 0, left: 0, width: "100%", height: "100%", display: "flex" };
  return (
    <div style={fill}>
      {row?.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={row.imageUrl} alt="" style={{ flex: 1, objectFit: "cover", opacity }} />
      ) : (
        <div style={{ display: "flex", flex: 1, backgroundImage: fallbackGradient(row?.name ?? "u25"), opacity }} />
      )}
      <div style={{ ...fill, backgroundImage: fade }} />
    </div>
  );
}

function Logo({ size, accent, color = "#fff" }: { size: number; accent: string; color?: string }) {
  return (
    <div style={{ display: "flex", fontSize: size, fontWeight: 800, letterSpacing: -0.5, color }}>
      UNIVER<span style={{ color: accent }}>25</span>
    </div>
  );
}

function Mono({ children, size, color, style }: { children: ReactNode; size: number; color: string; style?: CSSProperties }) {
  return (
    <div style={{ display: "flex", fontFamily: MONO, fontSize: size, color, letterSpacing: size * 0.08, textTransform: "uppercase", ...style }}>
      {children}
    </div>
  );
}

const first = (c: Ctx, cat: Category) => c.d.rows[cat][0];
const who = (c: Ctx) => (c.d.handle ? `@${c.d.handle}` : c.d.title);
const stat = (c: Ctx, row: ShareRow | undefined) => {
  if (!row) return "";
  const parts = [c.o.showPlays ? playsLabel(row.plays) : "", movementLabel(row)].filter(Boolean);
  return parts.join(" · ");
};

// ---------- 1. Perfil ----------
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
        <Mono size={24 * s} color={MUTED} style={{ textTransform: "none" }}>univer25</Mono>
      </div>
    </div>
  );
}

// ---------- 2. Neon ----------
function Neon(c: Ctx) {
  const { s, accent, on, d, W, H } = c;
  const pad = 64 * s;
  const landscape = W > H;
  const cover = Math.min(W * (landscape ? 0.22 : 0.4), H * 0.24);
  const covers = (
    <div style={{ display: "flex", position: "relative", width: cover * 2.1, height: cover * 1.35, justifyContent: "center" }}>
      <Cover row={first(c, "album")} size={cover} radius={20 * s} style={{ position: "absolute", left: 0, top: cover * 0.25, transform: "rotate(-12deg)", border: `${6 * s}px solid #fff`, boxShadow: "0 20px 40px rgba(0,0,0,.35)" }} />
      <Cover row={first(c, "track")} size={cover} radius={20 * s} style={{ position: "absolute", right: 0, top: cover * 0.3, transform: "rotate(10deg)", border: `${6 * s}px solid #fff`, boxShadow: "0 20px 40px rgba(0,0,0,.35)" }} />
      <Cover row={first(c, "artist")} size={cover} radius={20 * s} style={{ position: "absolute", left: cover * 0.55, top: 0, border: `${6 * s}px solid #fff`, boxShadow: "0 24px 48px rgba(0,0,0,.4)" }} />
    </div>
  );
  const table = (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", backgroundColor: BG, borderRadius: 32 * s, padding: `${28 * s}px ${36 * s}px`, gap: 18 * s }}>
      {CATS.map((cat) => (
        <div key={cat} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 24 * s }}>
          <Mono size={24 * s} color={MUTED}>{CATEGORY_LABEL[cat].one}</Mono>
          <div style={{ display: "flex", fontSize: 38 * s, fontWeight: 800, color: "#fff" }}>{clip(first(c, cat)?.name ?? "—", 22)}</div>
        </div>
      ))}
    </div>
  );
  const name = (
    <div style={{ display: "flex", flexDirection: "column", alignItems: landscape ? "flex-start" : "center", gap: 8 * s }}>
      <Mono size={28 * s} color={on} style={{ fontWeight: 700, letterSpacing: 6 * s }}>A semana de</Mono>
      <div style={{ display: "flex", fontSize: 104 * s, fontWeight: 800, fontStyle: "italic", color: on, letterSpacing: -2 }}>{clip(who(c), 14)}</div>
    </div>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: pad, backgroundColor: accent }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <Mono size={28 * s} color={on} style={{ fontWeight: 700 }}>UNIVER25</Mono>
        <Mono size={28 * s} color={on} style={{ fontWeight: 700 }}>{d.heading}</Mono>
      </div>
      {landscape ? (
        <div style={{ display: "flex", flex: 1, alignItems: "center", gap: 64 * s }}>
          {covers}
          <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 36 * s }}>
            {name}
            {table}
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", flex: 1, alignItems: "center", justifyContent: "space-around" }}>
          {covers}
          {name}
          {table}
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <Mono size={26 * s} color={on} style={{ fontWeight: 700 }}>{c.o.showPlays && d.totalPlays !== null ? playsLabel(d.totalPlays) : "univer25"}</Mono>
        <Mono size={26 * s} color={on} style={{ fontWeight: 700 }}>{d.range}</Mono>
      </div>
    </div>
  );
}

// ---------- 3. Resumo ----------
function Resumo(c: Ctx) {
  const { s, accent, on, d, W, H } = c;
  const pad = 64 * s;
  const landscape = W > H;
  const card = (cat: Category) => {
    const row = first(c, cat);
    const size = landscape ? 300 * s : Math.min(280 * s, H * 0.15);
    return (
      <div key={cat} style={{ display: "flex", flexDirection: landscape ? "column" : "row", flex: 1, gap: 32 * s, padding: 28 * s, borderRadius: 32 * s, backgroundColor: "rgba(255,255,255,0.05)", alignItems: landscape ? "flex-start" : "center" }}>
        <Cover row={row} size={size} radius={22 * s} />
        <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 6 * s }}>
          <Mono size={24 * s} color={accent} style={{ fontWeight: 700 }}>Top 1 {CATEGORY_LABEL[cat].one}</Mono>
          <div style={{ display: "flex", fontSize: 52 * s, fontWeight: 800, color: "#fff", lineHeight: 1.05 }}>{clip(row?.name ?? "—", 26)}</div>
          {row?.artist ? <div style={{ display: "flex", fontSize: 32 * s, color: MUTED }}>{clip(row.artist, 30)}</div> : null}
          <Mono size={28 * s} color={accent} style={{ textTransform: "none", fontWeight: 700, marginTop: 6 * s }}>{stat(c, row)}</Mono>
        </div>
      </div>
    );
  };
  const foot = [d.memberCount ? `${d.memberCount} ${d.memberCount === 1 ? "membro" : "membros"}` : null, c.o.showPlays && d.totalPlays !== null ? playsLabel(d.totalPlays) : null].filter(Boolean).join(" · ");
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: pad, gap: 36 * s, backgroundImage: `radial-gradient(circle at 30% 0%, #4a0b8a 0%, ${BG} 60%)` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Logo size={40 * s} accent={accent} />
        <div style={{ display: "flex", padding: `${8 * s}px ${24 * s}px`, borderRadius: 999, backgroundColor: accent, color: on, fontSize: 26 * s, fontWeight: 800 }}>Resumo</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 * s }}>
        <div style={{ display: "flex", fontSize: 104 * s, fontWeight: 800, color: "#fff", lineHeight: 1, letterSpacing: -2 }}>{clip(d.title, 18)}</div>
        <Mono size={30 * s} color={MUTED}>{`${d.heading} · ${d.range}`}</Mono>
      </div>
      <div style={{ display: "flex", flexDirection: landscape ? "row" : "column", flex: 1, gap: 24 * s }}>{CATS.map(card)}</div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <Mono size={24 * s} color={MUTED} style={{ textTransform: "none" }}>{foot}</Mono>
        <Mono size={24 * s} color={MUTED} style={{ textTransform: "none" }}>univer25</Mono>
      </div>
    </div>
  );
}

// ---------- 4. Faixas ----------
function Faixas(c: Ctx) {
  const { s, accent, d, W, H } = c;
  const landscape = W > H;
  const band = (cat: Category) => {
    const row = first(c, cat);
    const sub = [row?.artist, row && c.o.showPlays ? playsLabel(row.plays) : null].filter(Boolean).join(" · ");
    return (
      <div key={cat} style={{ position: "relative", display: "flex", flex: 1, overflow: "hidden", backgroundColor: SURFACE }}>
        <Backdrop row={row} opacity={0.55} fade={landscape ? "linear-gradient(0deg, rgba(15,0,35,.95) 10%, rgba(15,0,35,.2) 100%)" : "linear-gradient(90deg, rgba(15,0,35,.95) 15%, rgba(15,0,35,.35) 100%)"} />
        <div style={{ position: "absolute", right: 36 * s, bottom: -40 * s, display: "flex", fontSize: 340 * s, fontWeight: 800, fontStyle: "italic", color: "rgba(255,255,255,0.14)" }}>1</div>
        <div style={{ position: "absolute", left: 64 * s, right: 160 * s, bottom: 48 * s, display: "flex", flexDirection: "column", gap: 6 * s }}>
          <Mono size={26 * s} color={accent} style={{ fontWeight: 700 }}>{CATEGORY_LABEL[cat].one}</Mono>
          <div style={{ display: "flex", fontSize: 88 * s, fontWeight: 800, color: "#fff", lineHeight: 1.02 }}>{clip(row?.name ?? "—", landscape ? 14 : 18)}</div>
          {sub ? <div style={{ display: "flex", fontSize: 34 * s, color: MUTED }}>{sub}</div> : null}
        </div>
      </div>
    );
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", backgroundColor: BG }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", padding: `${56 * s}px ${64 * s}px ${36 * s}px` }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 * s }}>
          <Mono size={26 * s} color={MUTED}>{`${d.heading} · ${d.range}`}</Mono>
          <div style={{ display: "flex", fontSize: 76 * s, fontWeight: 800, color: "#fff", lineHeight: 1 }}>{clip(d.title, 20)}</div>
        </div>
        <div style={{ display: "flex", fontSize: 40 * s, fontWeight: 800, color: "#fff" }}>
          U<span style={{ color: accent }}>25</span>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: landscape ? "row" : "column", flex: 1 }}>{CATS.map(band)}</div>
    </div>
  );
}

// ---------- 5. Top 10 ----------
function Top10(c: Ctx) {
  const { s, accent, d, W, H, o } = c;
  const rows = d.rows[o.category];
  const landscape = W > H;
  const twoCols = W >= H * 0.95;
  const line = (row: ShareRow, i: number) => (
    <div key={i} style={{ display: "flex", alignItems: "center", gap: 22 * s, flex: 1 }}>
      <div style={{ display: "flex", width: 64 * s, justifyContent: "flex-end", fontSize: 44 * s, fontWeight: 800, color: "#fff" }}>{i + 1}</div>
      <Cover row={row} size={92 * s} radius={14 * s} />
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <div style={{ display: "flex", fontSize: 36 * s, fontWeight: 700, color: "#fff", lineHeight: 1.1 }}>{clip(row.name, twoCols ? 20 : 30)}</div>
        <Mono size={22 * s} color={MUTED} style={{ textTransform: "none" }}>
          {[o.category !== "artist" && row.artist ? clip(row.artist, 18) : null, stat(c, row)].filter(Boolean).join(" · ")}
        </Mono>
      </div>
    </div>
  );
  const list = rows.length ? (
    twoCols ? (
      <div style={{ display: "flex", flex: 1, gap: 32 * s }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>{rows.slice(0, 5).map((r, i) => line(r, i))}</div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>{rows.slice(5, 10).map((r, i) => line(r, i + 5))}</div>
      </div>
    ) : (
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>{rows.map((r, i) => line(r, i))}</div>
    )
  ) : (
    <div style={{ display: "flex", flex: 1, alignItems: "center", fontSize: 40 * s, color: MUTED }}>Sem itens nesta semana.</div>
  );
  const head = (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 * s }}>
      <Mono size={26 * s} color={accent} style={{ fontWeight: 700 }}>{`${clip(d.title, 22)} · ${CATEGORY_LABEL[o.category].many}`}</Mono>
      <div style={{ display: "flex", fontSize: 92 * s, fontWeight: 800, color: "#fff", lineHeight: 1 }}>
        {d.heading.replace(/#\d+$/, "").trim()}
        <span style={{ color: accent, marginLeft: 22 * s }}>{d.heading.match(/#\d+$/)?.[0] ?? ""}</span>
      </div>
      <Mono size={24 * s} color={MUTED}>{d.range}</Mono>
    </div>
  );
  if (landscape) {
    return (
      <div style={{ display: "flex", width: "100%", height: "100%", padding: 72 * s, gap: 64 * s, backgroundColor: BG }}>
        <div style={{ display: "flex", flexDirection: "column", width: 520 * s, justifyContent: "space-between" }}>
          {head}
          <Cover row={rows[0]} size={400 * s} radius={32 * s} />
          <Logo size={44 * s} accent={accent} />
        </div>
        {list}
      </div>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: 64 * s, gap: 40 * s, backgroundColor: BG }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        {head}
        <Cover row={rows[0]} size={(twoCols ? 200 : 240) * s} radius={28 * s} />
      </div>
      {list}
      <Logo size={40 * s} accent={accent} />
    </div>
  );
}

// ---------- 6. Post ----------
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
        <div style={{ display: "flex", fontSize: 28 * s, color: soft }}>{`${d.range} · univer25`}</div>
      </div>
    </div>
  );
}

const RENDER = { perfil: Perfil, neon: Neon, resumo: Resumo, faixas: Faixas, top10: Top10, post: Post } as const;

/** O JSX da imagem (largura e altura vêm do formato). */
export function renderShareImage(d: ShareImageData, o: ShareImageOptions) {
  const { width: W, height: H } = SHARE_FORMATS[o.format];
  const { color: accent, on } = SHARE_ACCENTS[o.accent];
  const s = Math.min(W, H) / 1080;
  const ctx: Ctx = { d, o, W, H, accent, on, s };
  return (
    <div style={{ display: "flex", width: W, height: H, fontFamily: "Geist", color: "#fff", backgroundColor: BG }}>{RENDER[o.template](ctx)}</div>
  );
}
