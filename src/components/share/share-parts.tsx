/**
 * Peças comuns das imagens de exportar (next/og / Satori): só flex e estilos inline.
 * Cores e fontes do site (globals.css): fundo #0f0023, superfícies roxas,
 * Open Sans nos títulos, Geist no texto e Geist Mono nas etiquetas.
 */
import type { CSSProperties, ReactNode } from "react";
import { clip, movementLabel, playsLabel, type SharePerson, type ShareImageData, type ShareImageOptions, type ShareRow } from "@/domain/share-image";
import type { Category } from "@/domain/types";

export const BG = "#0f0023";
export const SURFACE = "#20013c";
export const MUTED = "rgba(255,255,255,0.62)";
export const LINE = "rgba(255,255,255,0.12)";
const MONO = "Geist Mono";
const DISPLAY = "Open Sans";
export const CATS: Category[] = ["artist", "track", "album"];

export interface Ctx {
  d: ShareImageData;
  o: ShareImageOptions;
  W: number;
  H: number;
  accent: string;
  on: string;
  /** Escala: 1 quando o lado menor tem 1080. */
  s: number;
  /** Endereço do site no rodapé (de APP_URL). */
  site: string;
}

export const first = (c: Ctx, cat: Category) => c.d.rows[cat][0];
export const landscape = (c: Ctx) => c.W > c.H;
export const plays = (c: Ctx, row?: ShareRow) => (row && c.o.showPlays ? playsLabel(row.plays) : "");

/** Nome na imagem (12/12/2026): o @ da pessoa no perfil; o nome do grupo ou do especial. */
export const shareName = (d: ShareImageData) => (d.kind === "personal" && d.handle ? `@${d.handle}` : d.title);

/**
 * Nome longo (12/12/2026): primeiro a letra diminui até 60% do tamanho; só o que
 * ainda não couber é cortado com reticências. `chars` é quantas letras cabem no tamanho cheio.
 */
export function fitText(text: string, size: number, chars: number) {
  const scale = Math.max(0.6, Math.min(1, chars / Math.max(1, text.length)));
  return { size: size * scale, text: clip(text, Math.floor(chars / 0.6)) };
}

/** "Semana #5" → ["Semana", "#5"]; o especial fica inteiro. */
export function splitHeading(heading: string): [string, string] {
  const m = heading.match(/^(.*?)\s*(#\d+)$/);
  return m ? [m[1], m[2]] : [heading, ""];
}

/** Degradê do item sem capa (a cor sai do nome, sempre a mesma para o mesmo item). */
function fallbackGradient(seed: string) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return `linear-gradient(135deg, hsl(${h},70%,45%), hsl(${(h + 40) % 360},60%,18%))`;
}

export function Cover({ row, size, radius, style }: { row?: ShareRow; size: number; radius: number; style?: CSSProperties }) {
  const base: CSSProperties = { width: size, height: size, borderRadius: radius, flexShrink: 0, ...style };
  if (row?.imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={row.imageUrl} width={size} height={size} alt="" style={{ ...base, objectFit: "cover" }} />;
  }
  return <div style={{ ...base, display: "flex", backgroundImage: fallbackGradient(row?.name ?? "u25") }} />;
}

/** Foto que preenche o bloco inteiro, com o degradê por cima. */
export function Backdrop({ row, fade, opacity = 1 }: { row?: ShareRow; fade: string; opacity?: number }) {
  // Satori não estica filhos "absolute" pelos quatro lados: a camada é um flex que ocupa o bloco.
  const fill: CSSProperties = { position: "absolute", top: 0, left: 0, width: "100%", height: "100%", display: "flex" };
  return (
    <div style={fill}>
      {row?.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={row.imageUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 30%", opacity }} />
      ) : (
        <div style={{ display: "flex", flex: 1, backgroundImage: fallbackGradient(row?.name ?? "u25"), opacity }} />
      )}
      <div style={{ ...fill, backgroundImage: fade }} />
    </div>
  );
}

/** A cor predominante da capa espalhada pelo bloco: a própria capa, ampliada e bem desfocada. */
export function Glow({ row }: { row?: ShareRow }) {
  const fill: CSSProperties = { position: "absolute", top: 0, left: 0, width: "100%", height: "100%", display: "flex" };
  return (
    <div style={{ ...fill, overflow: "hidden" }}>
      {row?.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={row.imageUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", filter: "blur(90px)", transform: "scale(1.6)" }} />
      ) : (
        <div style={{ display: "flex", flex: 1, backgroundImage: fallbackGradient(row?.name ?? "u25") }} />
      )}
      <div style={{ ...fill, backgroundColor: "rgba(15,0,35,0.35)" }} />
    </div>
  );
}

/** Logo do site (provisório até o logo novo): UNIVER + 25 na cor de destaque. */
export function Logo({ size, accent, color = "#fff" }: { size: number; accent: string; color?: string }) {
  return (
    <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: size, fontWeight: 800, letterSpacing: -0.5, color }}>
      UNIVER<span style={{ color: accent }}>25</span>
    </div>
  );
}

export function Mono({ children, size, color, style }: { children: ReactNode; size: number; color: string; style?: CSSProperties }) {
  return (
    <div style={{ display: "flex", fontFamily: MONO, fontSize: size, color, letterSpacing: size * 0.06, textTransform: "uppercase", ...style }}>
      {children}
    </div>
  );
}

/** Título grande (Open Sans Extrabold, como Display e H1 do site). */
export function Title({ children, size, color = "#fff", style }: { children: ReactNode; size: number; color?: string; style?: CSSProperties }) {
  return (
    <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: size, fontWeight: 800, color, lineHeight: 1.05, letterSpacing: -size * 0.01, ...style }}>
      {children}
    </div>
  );
}

/** Título que diminui sozinho com nomes longos (ver fitText). */
export function FitTitle({ children, size, chars, color, style }: { children: string; size: number; chars: number; color?: string; style?: CSSProperties }) {
  const f = fitText(children, size, chars);
  return (
    <Title size={f.size} color={color} style={style}>
      {f.text}
    </Title>
  );
}

/** Etiqueta cheia na cor de destaque (o "Resumo semanal" e as categorias do Figma). */
export function Pill({ children, c, size }: { children: ReactNode; c: Ctx; size: number }) {
  return (
    <div style={{ display: "flex", alignSelf: "flex-start", padding: `${size * 0.35}px ${size * 0.9}px`, borderRadius: 999, backgroundColor: c.accent, color: c.on, fontSize: size, fontWeight: 700 }}>
      {children}
    </div>
  );
}

/** Etiqueta escura com texto mono (os "number_e" do Figma). */
export function Tag({ children, size, color, bg = "rgba(15,0,35,0.72)" }: { children: ReactNode; size: number; color: string; bg?: string }) {
  return (
    <div style={{ display: "flex", alignSelf: "flex-start", padding: `${size * 0.25}px ${size * 0.5}px`, borderRadius: size * 0.35, backgroundColor: bg }}>
      <Mono size={size} color={color} style={{ fontWeight: 700 }}>
        {children}
      </Mono>
    </div>
  );
}

/** Bolinhas dos membros (ou da pessoa), sobrepostas. */
export function People({ people, size, ring = BG }: { people?: SharePerson[]; size: number; ring?: string }) {
  if (!people?.length) return null;
  return (
    <div style={{ display: "flex" }}>
      {people.slice(0, 8).map((p, i) => {
        const base: CSSProperties = { width: size, height: size, borderRadius: 999, border: `${Math.max(2, size * 0.07)}px solid ${ring}`, marginLeft: i ? -size * 0.28 : 0, flexShrink: 0 };
        return p.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={p.avatarUrl} width={size} height={size} alt="" style={{ ...base, objectFit: "cover" }} />
        ) : (
          <div key={i} style={{ ...base, display: "flex", alignItems: "center", justifyContent: "center", backgroundImage: "linear-gradient(135deg,#ff3fa4,#7901c5)", color: "#fff", fontSize: size * 0.42, fontWeight: 800 }}>
            {p.name.slice(0, 1).toUpperCase()}
          </div>
        );
      })}
    </div>
  );
}

/** "▲2", "▼3", "NEW", "RE" sem cor própria (pedido de 11/12/2026). */
export function Move({ row, size }: { row?: ShareRow; size: number }) {
  const label = row ? movementLabel(row) : "";
  if (!label || label === "=") return null;
  return (
    <Mono size={size} color={MUTED} style={{ fontWeight: 700, letterSpacing: 0 }}>
      {label}
    </Mono>
  );
}
