/**
 * Os gêneros do Mix (regras › Social da Fase 3 › Estatísticas do grupo).
 * Decidido em 28/11/2026: no máximo 5, amplos. Cada um junta as tags do
 * Last.fm que caem nele (tudo em minúsculas, como o Last.fm usa). A primeira
 * tag do artista (a mais forte) que estiver aqui define o gênero; as que não
 * estão (ex.: "seen live", "female vocalists", "british") são ignoradas.
 * "funk" sozinho fica de fora: no Last.fm costuma ser o funk americano.
 * O banco aceita os mesmos ids (um teste confere).
 */
import type { GenreId } from "@/domain/group-stats";

export type { GenreId };

export interface Genre {
  id: GenreId;
  label: string;
  /** Tags do Last.fm que contam como este gênero. */
  tags: string[];
}

export const GENRES: Genre[] = [
  {
    id: "pop",
    label: "Pop",
    tags: ["pop", "dance pop", "synthpop", "electropop", "k-pop", "kpop", "j-pop", "hyperpop", "art pop", "indie pop", "teen pop", "latin", "latin pop", "reggaeton", "bubblegum pop"],
  },
  {
    id: "rock",
    label: "Rock",
    tags: ["rock", "indie", "indie rock", "alternative", "alternative rock", "punk", "pop punk", "metal", "heavy metal", "grunge", "emo", "post-punk", "shoegaze", "folk", "singer-songwriter"],
  },
  {
    id: "hip-hop",
    label: "Hip-hop",
    tags: ["hip-hop", "hip hop", "rap", "trap", "r&b", "rnb", "soul", "neo-soul", "contemporary r&b", "drill", "grime"],
  },
  {
    id: "eletronica",
    label: "Eletrônica",
    tags: ["electronic", "electronica", "dance", "edm", "house", "techno", "trance", "dubstep", "drum and bass", "disco", "nu disco", "electro", "ambient"],
  },
  {
    id: "brasileira",
    label: "Brasileira",
    tags: ["mpb", "brazilian", "brasil", "brazil", "funk carioca", "brazilian funk", "baile funk", "sertanejo", "samba", "pagode", "bossa nova", "forro", "forró", "axe", "axé", "brega", "piseiro", "arrocha"],
  },
];

export function genreLabel(id: GenreId): string {
  return GENRES.find((g) => g.id === id)?.label ?? id;
}
