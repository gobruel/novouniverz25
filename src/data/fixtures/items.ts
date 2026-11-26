import type { ItemAlias, MusicItem } from "@/domain/types";

/**
 * Itens musicais fictícios. Cobrem acentos, alfabetos não latinos,
 * nome muito longo, remix/feat como itens distintos e imagens ausentes
 * ou quebradas (imageUrl nulo ou inválido).
 */
export const items: MusicItem[] = [
  // Artistas
  { id: "a-madonna", category: "artist", name: "Madonna", mbid: "79239441-bfd5-4981-a70c-55c3f15c1287", imageUrl: null },
  { id: "a-charli", category: "artist", name: "Charli xcx", imageUrl: null },
  { id: "a-glee", category: "artist", name: "Glee Cast", imageUrl: "https://example.invalid/glee.jpg" },
  { id: "a-kaya", category: "artist", name: "Kaya Conky", imageUrl: null },
  { id: "a-ariana", category: "artist", name: "Ariana Grande", imageUrl: null },
  { id: "a-slayyyter", category: "artist", name: "Slayyyter", imageUrl: null },
  { id: "a-lesserafim", category: "artist", name: "LE SSERAFIM", imageUrl: null },
  { id: "a-beyonce", category: "artist", name: "Beyoncé", imageUrl: null },
  { id: "a-utada", category: "artist", name: "宇多田ヒカル", imageUrl: null },
  { id: "a-anitta", category: "artist", name: "Anitta", imageUrl: null },
  { id: "a-caetano", category: "artist", name: "Caetano Veloso", imageUrl: null },
  { id: "a-rosalia", category: "artist", name: "ROSALÍA", imageUrl: null },
  { id: "a-pabllo", category: "artist", name: "Pabllo Vittar", imageUrl: null },

  // Músicas
  { id: "t-360", category: "track", name: "360", artistName: "Charli xcx", imageUrl: null },
  { id: "t-360-remix", category: "track", name: "360 (feat. Robyn & Yung Lean)", artistName: "Charli xcx", imageUrl: null },
  { id: "t-texas-holdem", category: "track", name: "TEXAS HOLD 'EM", artistName: "Beyoncé", imageUrl: null },
  { id: "t-vogue", category: "track", name: "Vogue", artistName: "Madonna", imageUrl: null },
  { id: "t-yes-and", category: "track", name: "yes, and?", artistName: "Ariana Grande", imageUrl: null },
  { id: "t-antifragile", category: "track", name: "ANTIFRAGILE", artistName: "LE SSERAFIM", imageUrl: null },
  { id: "t-first-love", category: "track", name: "First Love", artistName: "宇多田ヒカル", imageUrl: null },
  { id: "t-envolver", category: "track", name: "Envolver", artistName: "Anitta", imageUrl: null },
  { id: "t-sozinho", category: "track", name: "Sozinho", artistName: "Caetano Veloso", imageUrl: null },
  {
    id: "t-longa",
    category: "track",
    name: "A Canção Mais Longa Já Registrada no Last.fm Por Alguém Que Não Sabia Quando Parar de Escrever o Título (Versão Estendida ao Vivo)",
    artistName: "Kaya Conky",
    imageUrl: null,
  },

  // Álbuns
  { id: "al-brat", category: "album", name: "BRAT", artistName: "Charli xcx", imageUrl: null },
  // Mesmo item com grafias diferentes no Last.fm ("Cowboy Carter" e "COWBOY CARTER"), unido por alias.
  { id: "al-cowboy-carter", category: "album", name: "Cowboy Carter", artistName: "Beyoncé", imageUrl: null },
  { id: "al-eternal-sunshine", category: "album", name: "eternal sunshine", artistName: "Ariana Grande", imageUrl: null },
  { id: "al-confessions", category: "album", name: "Confessions on a Dance Floor", artistName: "Madonna", imageUrl: null },
  { id: "al-motomami", category: "album", name: "MOTOMAMI", artistName: "ROSALÍA", imageUrl: null },
  { id: "al-batida", category: "album", name: "Batidão Tropical", artistName: "Pabllo Vittar", imageUrl: null },
];

export const itemAliases: ItemAlias[] = [
  { normalizedName: "cowboy carter", category: "album", itemId: "al-cowboy-carter" },
];
