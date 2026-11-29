import type { Category } from "@/domain/types";

/** Categorias do chart, na ordem das telas. */
export const CATEGORIES: Category[] = ["artist", "track", "album"];

export const CATEGORY_LABEL: Record<Category, string> = { artist: "Artista", track: "Música", album: "Álbum" };

/** Opções do seletor Artista / Música / Álbum. */
export const CATEGORY_OPTIONS = CATEGORIES.map((value) => ({ value, label: CATEGORY_LABEL[value] }));

/** Cor de cada categoria no Comparar (na informação, nunca no número; decidido em 29/11/2026). */
export const CATEGORY_COLOR: Record<Category, { dot: string; text: string }> = {
  artist: { dot: "bg-primary-300", text: "text-primary-200" },
  track: { dot: "bg-secondary-500", text: "text-secondary-500" },
  album: { dot: "bg-warning-500", text: "text-warning-500" },
};
