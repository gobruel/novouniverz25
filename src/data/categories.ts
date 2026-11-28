import type { Category } from "@/domain/types";

/** Categorias do chart, na ordem das telas. */
export const CATEGORIES: Category[] = ["artist", "track", "album"];

export const CATEGORY_LABEL: Record<Category, string> = { artist: "Artista", track: "Música", album: "Álbum" };

/** Opções do seletor Artista / Música / Álbum. */
export const CATEGORY_OPTIONS = CATEGORIES.map((value) => ({ value, label: CATEGORY_LABEL[value] }));
