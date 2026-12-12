/**
 * Exportar como imagem (regras › Exportar): modelos, formatos e textos da imagem.
 * Só regras puras; a geração fica em /api/exportar e a janela em ExportShare.
 */
import type { Category, Movement } from "./types";

export type ShareTemplate = "resumo" | "faixas" | "capas" | "top10" | "top5" | "perfil" | "post";
export type ShareFormat = "story" | "retrato" | "quadrado" | "paisagem";
export type ShareAccent = "roxo" | "lima" | "rosa" | "laranja";

/**
 * Modelos (11/12/2026): os cinco primeiros vêm da ideia do Gabriel no Figma
 * (https://www.figma.com/design/a54Tvcf4iCTZa4Y4ivCCC6), com as fontes e cores do site.
 * "Perfil" e "Post" são os antigos: [DECIDIR] se saem.
 */
export const SHARE_TEMPLATES: { id: ShareTemplate; label: string; hint: string }[] = [
  { id: "resumo", label: "Resumo", hint: "O #1 artista em destaque, música e álbum embaixo" },
  { id: "faixas", label: "Faixas", hint: "Uma faixa por categoria, com o 1 grande" },
  { id: "capas", label: "Capas", hint: "As três capas e os #1 da semana" },
  { id: "top10", label: "Top 10", hint: "As dez primeiras de uma categoria" },
  { id: "top5", label: "Top 5 ×3", hint: "O top 5 de artistas, músicas e álbuns" },
  { id: "perfil", label: "Perfil", hint: "Foto, nome e o #1 de cada categoria" },
  { id: "post", label: "Post", hint: "Cartão claro com o texto da semana" },
];

/** Formatos de cada modelo: os novos só têm story e paisagem, como no Figma. */
export const TEMPLATE_FORMATS: Record<ShareTemplate, ShareFormat[]> = {
  resumo: ["story", "paisagem"],
  faixas: ["story", "paisagem"],
  capas: ["story", "paisagem"],
  top10: ["story", "paisagem"],
  top5: ["story", "paisagem"],
  perfil: ["story", "retrato", "quadrado", "paisagem"],
  post: ["story", "retrato", "quadrado", "paisagem"],
};

export const SHARE_FORMATS: Record<ShareFormat, { label: string; width: number; height: number }> = {
  story: { label: "Story (9:16)", width: 1080, height: 1920 },
  retrato: { label: "Feed (4:5)", width: 1080, height: 1350 },
  quadrado: { label: "Quadrado (1:1)", width: 1080, height: 1080 },
  paisagem: { label: "Paisagem (16:9)", width: 1920, height: 1080 },
};

/** Por enquanto (11/12/2026) a imagem sai só em lima; a escolha de cor volta quando o Gabriel pedir. */
export const SHARE_ACCENT_PICKER = false;

/** Cor de destaque e a cor do texto sobre ela. */
export const SHARE_ACCENTS: Record<ShareAccent, { label: string; color: string; on: string }> = {
  roxo: { label: "Roxo", color: "#b26bff", on: "#0f0023" },
  lima: { label: "Lima", color: "#a0ff3f", on: "#0f0023" },
  rosa: { label: "Rosa", color: "#ff5fae", on: "#0f0023" },
  laranja: { label: "Laranja", color: "#ffae07", on: "#0f0023" },
};

/** Formato que cada modelo usa ao ser escolhido (o top 10 nasceu deitado). */
export const DEFAULT_FORMAT: Record<ShareTemplate, ShareFormat> = {
  resumo: "story",
  faixas: "story",
  capas: "story",
  top10: "story",
  top5: "story",
  perfil: "story",
  post: "retrato",
};

/** Modelos que mostram uma categoria só. */
export const SINGLE_CATEGORY: ReadonlySet<ShareTemplate> = new Set(["top10", "post"]);

/** Endereço do site na imagem: vem de APP_URL (muda sozinho quando o domínio mudar). */
export function siteLabel(appUrl: string | undefined): string {
  try {
    return appUrl ? new URL(appUrl).host.replace(/^www\./, "") : "univer25";
  } catch {
    return "univer25";
  }
}

export interface ShareRow {
  name: string;
  artist?: string;
  imageUrl?: string | null;
  plays: number;
  /** Sem movimento no chart pessoal. */
  movement?: Movement;
  delta?: number;
  weeksOnChart?: number;
  /** Melhor posição até esta semana. */
  peak?: number;
  /** Semanas em #1 até esta semana. */
  weeksAtOne?: number;
}

/** Quem aparece nas bolinhas do topo: os membros do grupo ou a própria pessoa. */
export interface SharePerson {
  name: string;
  avatarUrl?: string | null;
}

/**
 * Destaque da linha (11/12/2026, "alguma info babado"): o fato mais marcante do item na semana.
 * Vazio quando não há nada a dizer (o chart pessoal não tem movimento).
 */
export function rowHighlight(row: ShareRow, position: number): string {
  if (position === 1 && (row.weeksAtOne ?? 0) >= 2) return `${row.weeksAtOne}ª semana no #1`;
  if (row.movement === "new") return position === 1 ? "Estreia no #1" : "Estreia";
  if (row.movement === "re-entry") return "Voltou com tudo";
  if (position === 1 && row.movement === "up") return "Novo #1";
  if (row.movement === "up" && (row.delta ?? 0) >= 5) return `Subiu ${row.delta}`;
  if (row.movement === "up" && row.peak === position && (row.weeksOnChart ?? 0) > 1) return "Novo pico";
  if ((row.weeksOnChart ?? 0) >= 10) return `${row.weeksOnChart} semanas no chart`;
  return "";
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
  /** Até 8 pessoas para as bolinhas (grupo: membros; perfil: a pessoa). */
  people?: SharePerson[];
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
  if (!TEMPLATES.has(template) || !TEMPLATE_FORMATS[template].includes(format) || !(accent in SHARE_ACCENTS)) return null;
  if (category !== "artist" && category !== "track" && category !== "album") return null;
  return { template, format, accent, category, showPlays: o.showPlays !== false };
}

/** Só capas e fotos destes endereços entram na imagem (o servidor não busca qualquer URL). */
const IMAGE_HOSTS = [/\.dzcdn\.net$/, /^lastfm(-img)?\.freetls\.fastly\.net$/, /\.supabase\.co$/, /^e-cdns-images\.dzcdn\.net$/];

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
        peak: x.peak === undefined ? undefined : num(x.peak),
        weeksAtOne: x.weeksAtOne === undefined ? undefined : num(x.weeksAtOne),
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
    people: Array.isArray(d.people)
      ? (d.people as unknown[]).slice(0, 8).map((p) => {
          const x = (p ?? {}) as Record<string, unknown>;
          return { name: str(x.name, 60) || "?", avatarUrl: allowedImage(x.avatarUrl) };
        })
      : undefined,
    rows,
  };
}
