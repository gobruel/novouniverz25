/**
 * Estado da tela de Grupo na URL (?aba=, ?categoria=, ?semana=), para o
 * Dashboard abrir direto numa categoria e o "voltar" do navegador funcionar.
 */
import type { Category } from "@/domain/types";

export type GroupTab = "chart" | "feed" | "conquistas" | "almanaque" | "membros" | "configuracao";

export const GROUP_TABS: GroupTab[] = ["chart", "feed", "conquistas", "almanaque", "membros", "configuracao"];

export const CATEGORY_PARAM: Record<Category, string> = { artist: "artista", track: "musica", album: "album" };

export function parseTab(value: string | null): GroupTab {
  return GROUP_TABS.includes(value as GroupTab) ? (value as GroupTab) : "chart";
}

export function parseCategory(value: string | null): Category {
  const found = (Object.entries(CATEGORY_PARAM) as [Category, string][]).find(([, v]) => v === value);
  return found ? found[0] : "artist";
}

/** Link para o grupo, opcionalmente numa categoria do chart. */
export function groupHref(slug: string, category?: Category) {
  return category && category !== "artist" ? `/grupo/${slug}?categoria=${CATEGORY_PARAM[category]}` : `/grupo/${slug}`;
}

/**
 * Semana pedida em ?semana=: o número da semana no grupo ("5", usado no link
 * compartilhado) ou o ID da semana (links antigos e navegação). -1 se não existir.
 */
export function findWeekIndex(weeks: { id: string }[], requested: string | null): number {
  if (!requested) return -1;
  if (/^\d+$/.test(requested)) {
    const n = Number(requested);
    return n >= 1 && n <= weeks.length ? n - 1 : -1;
  }
  return weeks.findIndex((w) => w.id === requested);
}

/** Título e descrição do link compartilhado (prévia ao colar). Não lê o banco: o grupo é privado. */
export function shareLinkText(semana: string | null, especial: string | null): { title: string; description: string } {
  const description = "Chart musical do grupo no UNIVER25.";
  if (especial) return { title: "Chart especial · UNIVER25", description };
  if (semana && /^\d+$/.test(semana)) return { title: `Semana #${semana} · UNIVER25`, description };
  return { title: "Grupo · UNIVER25", description };
}
