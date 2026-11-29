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
