/**
 * Exportar como imagem (regras › Exportar): modelos, formatos e textos da imagem.
 * Só regras puras; a geração fica em /api/exportar e a janela em ExportShare.
 */
import type { Category, Movement } from "./types";

export type ShareTemplate = "perfil" | "neon" | "resumo" | "faixas" | "top10" | "post";
export type ShareFormat = "story" | "retrato" | "quadrado" | "paisagem";
export type ShareAccent = "roxo" | "lima" | "rosa" | "laranja";

export const SHARE_TEMPLATES: { id: ShareTemplate; label: string; hint: string }[] = [
  { id: "perfil", label: "Perfil", hint: "Foto, nome e o #1 de cada categoria" },
  { id: "neon", label: "Neon", hint: "Capas empilhadas e a semana em destaque" },
  { id: "resumo", label: "Resumo", hint: "Os três #1 com plays e movimento" },
  { id: "faixas", label: "Faixas", hint: "Uma faixa por categoria, com o 1 grande" },
  { id: "top10", label: "Top 10", hint: "As dez primeiras de uma categoria" },
  { id: "post", label: "Post", hint: "Cartão claro com o texto da semana" },
];

export const SHARE_FORMATS: Record<ShareFormat, { label: string; width: number; height: number }> = {
  story: { label: "Story (9:16)", width: 1080, height: 1920 },
  retrato: { label: "Feed (4:5)", width: 1080, height: 1350 },
  quadrado: { label: "Quadrado (1:1)", width: 1080, height: 1080 },
  paisagem: { label: "Paisagem (16:9)", width: 1920, height: 1080 },
};

/** Cor de destaque e a cor do texto sobre ela. */
export const SHARE_ACCENTS: Record<ShareAccent, { label: string; color: string; on: string }> = {
  roxo: { label: "Roxo", color: "#b26bff", on: "#0f0023" },
  lima: { label: "Lima", color: "#a0ff3f", on: "#0f0023" },
  rosa: { label: "Rosa", color: "#ff5fae", on: "#0f0023" },
  laranja: { label: "Laranja", color: "#ffae07", on: "#0f0023" },
};

/** Formato que cada modelo usa ao ser escolhido (o top 10 nasceu deitado). */
export const DEFAULT_FORMAT: Record<ShareTemplate, ShareFormat> = {
  perfil: "story",
  neon: "story",
  resumo: "story",
  faixas: "story",
  top10: "paisagem",
  post: "retrato",
};

/** Modelos que mostram uma categoria só. */
export const SINGLE_CATEGORY: ReadonlySet<ShareTemplate> = new Set(["top10", "post"]);

export interface ShareRow {
  name: string;
  artist?: string;
  imageUrl?: string | null;
  plays: number;
  /** Sem movimento no chart pessoal. */
  movement?: Movement;
  delta?: number;
  weeksOnChart?: number;
}

/** Dados da imagem (o mesmo para grupo e perfil). */
export interface ShareImageData {
  kind: "group" | "personal";
  title: string;
  handle?: string;
  avatarUrl?: string | null;
  /** "Semana #5" ou o nome do especial. */
  heading: string;
  /** "20–26 nov". */
  range: string;
  totalPlays: number | null;
  memberCount?: number;
  rows: Record<Category, ShareRow[]>;
}

/** A imagem tem o que mostrar: pelo menos uma linha em alguma categoria (semana sem dados não exporta). */
export function hasShareRows(data: ShareImageData): boolean {
  return Object.values(data.rows).some((rows) => rows.length > 0);
}

export interface ShareImageOptions {
  template: ShareTemplate;
  format: ShareFormat;
  accent: ShareAccent;
  category: Category;
  showPlays: boolean;
}

export const CATEGORY_LABEL: Record<Category, { one: string; many: string }> = {
  artist: { one: "Artista", many: "Artistas" },
  track: { one: "Música", many: "Músicas" },
  album: { one: "Álbum", many: "Álbuns" },
};

/** "▲2", "▼3", "NEW", "RE", "=" (vazio sem movimento). */
export function movementLabel(row: Pick<ShareRow, "movement" | "delta">): string {
  switch (row.movement) {
    case "new":
      return "NEW";
    case "re-entry":
      return "RE";
    case "up":
      return `▲${row.delta ?? ""}`;
    case "down":
      return `▼${row.delta ?? ""}`;
    case "same":
      return "=";
    default:
      return "";
  }
}

/** "24 plays" / "1 play". */
export function playsLabel(n: number): string {
  return `${n.toLocaleString("pt-BR")} ${n === 1 ? "play" : "plays"}`;
}

/** Corta com reticências (a imagem não quebra nomes enormes em muitas linhas). */
export function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, Math.max(1, max - 1)).trimEnd()}…` : text;
}

/** Frase do modelo Post: quem é o #1 e há quanto tempo está no chart. */
export function postSentence(data: ShareImageData, category: Category): string {
  const first = data.rows[category][0];
  if (!first) return `Ainda não há ${CATEGORY_LABEL[category].many.toLowerCase()} nesta semana.`;
  const where = data.kind === "group" ? `${CATEGORY_LABEL[category].many.toLowerCase()} do grupo` : CATEGORY_LABEL[category].many.toLowerCase();
  const fresh = first.movement === "new" || first.movement === "up" || first.movement === "re-entry";
  const lead = fresh ? `é o novo #1 de ${where}` : first.movement === "same" ? `segue #1 de ${where}` : `é o #1 de ${where}`;
  const weeks = first.weeksOnChart ? ` É a ${first.weeksOnChart}ª semana no chart.` : "";
  return `${first.name} ${lead}, com ${playsLabel(first.plays)}.${weeks}`;
}

const TEMPLATES = new Set(SHARE_TEMPLATES.map((t) => t.id));

/** Confere as opções vindas da janela (o servidor não confia no corpo). */
export function parseShareOptions(raw: unknown): ShareImageOptions | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const template = o.template as ShareTemplate;
  const format = o.format as ShareFormat;
  const accent = o.accent as ShareAccent;
  const category = o.category as Category;
  if (!TEMPLATES.has(template) || !(format in SHARE_FORMATS) || !(accent in SHARE_ACCENTS)) return null;
  if (category !== "artist" && category !== "track" && category !== "album") return null;
  return { template, format, accent, category, showPlays: o.showPlays !== false };
}

/** Só capas e fotos destes endereços entram na imagem (o servidor não busca qualquer URL). */
const IMAGE_HOSTS = [/\.dzcdn\.net$/, /^lastfm\.freetls\.fastly\.net$/, /\.supabase\.co$/, /^e-cdns-images\.dzcdn\.net$/];

export function allowedImage(url: unknown): string | null {
  if (typeof url !== "string" || url.length > 600) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && IMAGE_HOSTS.some((h) => h.test(u.hostname)) ? u.toString() : null;
  } catch {
    return null;
  }
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0);
const MOVES = new Set<Movement>(["new", "re-entry", "up", "down", "same"]);

/** Confere os dados (até 10 linhas por categoria, textos curtos, imagens permitidas). */
export function parseShareData(raw: unknown): ShareImageData | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Record<string, unknown>;
  const rowsIn = (d.rows ?? {}) as Record<string, unknown>;
  const rows = {} as Record<Category, ShareRow[]>;
  for (const c of ["artist", "track", "album"] as Category[]) {
    const list = Array.isArray(rowsIn[c]) ? (rowsIn[c] as unknown[]).slice(0, 10) : [];
    rows[c] = list.map((r) => {
      const x = (r ?? {}) as Record<string, unknown>;
      const movement = MOVES.has(x.movement as Movement) ? (x.movement as Movement) : undefined;
      return {
        name: str(x.name, 120) || "—",
        artist: str(x.artist, 120) || undefined,
        imageUrl: allowedImage(x.imageUrl),
        plays: num(x.plays),
        movement,
        delta: x.delta === undefined ? undefined : num(x.delta),
        weeksOnChart: x.weeksOnChart === undefined ? undefined : num(x.weeksOnChart),
      };
    });
  }
  return {
    kind: d.kind === "personal" ? "personal" : "group",
    title: str(d.title, 80) || "UNIVER25",
    handle: str(d.handle, 40) || undefined,
    avatarUrl: allowedImage(d.avatarUrl),
    heading: str(d.heading, 60),
    range: str(d.range, 40),
    totalPlays: d.totalPlays === null ? null : num(d.totalPlays),
    memberCount: d.memberCount === undefined ? undefined : num(d.memberCount),
    rows,
  };
}
