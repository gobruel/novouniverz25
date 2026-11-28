/**
 * Os gêneros do Mix (regras › Social da Fase 3 › Estatísticas do grupo).
 * Decidido em 28/11/2026: lista de 16; a coluna do chart mostra os 5 maiores.
 * Cada gênero junta as tags do Last.fm que caem nele (em minúsculas, como o
 * Last.fm usa). A primeira tag do artista (a mais forte) que estiver aqui define
 * o gênero; as outras (ex.: "seen live", "female vocalists", "british") são ignoradas.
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
  { id: "pop", label: "Pop", tags: ["pop", "dance pop", "synthpop", "synth-pop", "electropop", "j-pop", "hyperpop", "art pop", "teen pop", "bubblegum pop", "pop rock"] },
  { id: "rock", label: "Rock", tags: ["rock", "classic rock", "hard rock", "punk", "pop punk", "punk rock", "grunge", "post-punk", "emo", "garage rock"] },
  { id: "indie", label: "Indie", tags: ["indie", "indie rock", "indie pop", "alternative", "alternative rock", "shoegaze", "dream pop", "bedroom pop", "folk", "indie folk", "singer-songwriter", "lo-fi"] },
  { id: "metal", label: "Metal", tags: ["metal", "heavy metal", "metalcore", "death metal", "black metal", "thrash metal", "nu metal", "progressive metal"] },
  { id: "hip-hop", label: "Hip-hop", tags: ["hip-hop", "hip hop", "rap", "trap", "drill", "grime", "underground hip-hop"] },
  { id: "rnb", label: "R&B", tags: ["r&b", "rnb", "soul", "neo-soul", "neo soul", "contemporary r&b", "alternative r&b"] },
  { id: "eletronica", label: "Eletrônica", tags: ["electronic", "electronica", "dance", "edm", "house", "techno", "trance", "dubstep", "drum and bass", "disco", "nu disco", "electro", "ambient"] },
  { id: "k-pop", label: "K-pop", tags: ["k-pop", "kpop", "korean", "k-rap", "k-r&b"] },
  { id: "latina", label: "Latina", tags: ["latin", "latin pop", "reggaeton", "urbano latino", "latin trap", "bachata", "salsa", "cumbia"] },
  { id: "funk", label: "Funk", tags: ["funk carioca", "brazilian funk", "baile funk", "funk brasileiro", "funk ostentacao", "brega funk"] },
  { id: "mpb", label: "MPB", tags: ["mpb", "brazilian", "brasil", "brazil", "musica popular brasileira", "bossa nova", "nova mpb", "axe", "axé", "brega", "forro", "forró", "piseiro", "arrocha"] },
  { id: "sertanejo", label: "Sertanejo", tags: ["sertanejo", "sertanejo universitario", "sertanejo universitário", "modao"] },
  { id: "samba-pagode", label: "Samba e pagode", tags: ["samba", "pagode", "samba-enredo", "partido alto"] },
  { id: "gospel", label: "Gospel", tags: ["gospel", "christian", "worship", "gospel brasileiro", "christian rock"] },
  { id: "jazz", label: "Jazz", tags: ["jazz", "smooth jazz", "vocal jazz", "blues"] },
  { id: "country", label: "Country", tags: ["country", "americana", "bluegrass", "country pop"] },
];

/** Quantos gêneros a coluna do chart mostra. */
export const GENRES_SHOWN = 5;

export function genreLabel(id: GenreId): string {
  return GENRES.find((g) => g.id === id)?.label ?? id;
}
