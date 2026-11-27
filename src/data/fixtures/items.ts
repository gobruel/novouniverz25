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
  { id: "a-sabrina", category: "artist", name: "Sabrina Carpenter", imageUrl: null },
  { id: "a-chappell", category: "artist", name: "Chappell Roan", imageUrl: null },
  { id: "a-gaga", category: "artist", name: "Lady Gaga", imageUrl: null },
  { id: "a-dualipa", category: "artist", name: "Dua Lipa", imageUrl: null },
  { id: "a-gal", category: "artist", name: "Gal Costa", imageUrl: null },
  { id: "a-marina", category: "artist", name: "Marina Sena", imageUrl: null },
  { id: "a-ludmilla", category: "artist", name: "Ludmilla", imageUrl: null },
  { id: "a-bjork", category: "artist", name: "Björk", imageUrl: null },
  { id: "a-fka", category: "artist", name: "FKA twigs", imageUrl: null },
  { id: "a-newjeans", category: "artist", name: "NewJeans", imageUrl: null },
  { id: "a-iu", category: "artist", name: "아이유", imageUrl: null },
  { id: "a-kylie", category: "artist", name: "Kylie Minogue", imageUrl: null },
  { id: "a-robyn", category: "artist", name: "Robyn", imageUrl: null },
  { id: "a-tems", category: "artist", name: "Tems", imageUrl: null },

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
  { id: "t-bring", category: "track", name: "Bring Your Love", artistName: "Madonna", imageUrl: null },
  { id: "t-espresso", category: "track", name: "Espresso", artistName: "Sabrina Carpenter", imageUrl: null },
  { id: "t-pink-pony", category: "track", name: "Pink Pony Club", artistName: "Chappell Roan", imageUrl: null },
  { id: "t-abracadabra", category: "track", name: "Abracadabra", artistName: "Lady Gaga", imageUrl: null },
  { id: "t-houdini", category: "track", name: "Houdini", artistName: "Dua Lipa", imageUrl: null },
  { id: "t-supernatural", category: "track", name: "Supernatural", artistName: "NewJeans", imageUrl: null },
  { id: "t-padam", category: "track", name: "Padam Padam", artistName: "Kylie Minogue", imageUrl: null },
  { id: "t-dancing-own", category: "track", name: "Dancing On My Own", artistName: "Robyn", imageUrl: null },

  // Álbuns
  { id: "al-brat", category: "album", name: "BRAT", artistName: "Charli xcx", imageUrl: null },
  // Mesmo item com grafias diferentes no Last.fm ("Cowboy Carter" e "COWBOY CARTER"), unido por alias.
  { id: "al-cowboy-carter", category: "album", name: "Cowboy Carter", artistName: "Beyoncé", imageUrl: null },
  { id: "al-eternal-sunshine", category: "album", name: "eternal sunshine", artistName: "Ariana Grande", imageUrl: null },
  { id: "al-confessions", category: "album", name: "Confessions on a Dance Floor", artistName: "Madonna", imageUrl: null },
  { id: "al-motomami", category: "album", name: "MOTOMAMI", artistName: "ROSALÍA", imageUrl: null },
  { id: "al-batida", category: "album", name: "Batidão Tropical", artistName: "Pabllo Vittar", imageUrl: null },
  { id: "al-confessions-2", category: "album", name: "CONFESSIONS II", artistName: "Madonna", imageUrl: null },
  { id: "al-mayhem", category: "album", name: "MAYHEM", artistName: "Lady Gaga", imageUrl: null },
  { id: "al-short-n-sweet", category: "album", name: "Short n' Sweet", artistName: "Sabrina Carpenter", imageUrl: null },
  { id: "al-midwest", category: "album", name: "The Rise and Fall of a Midwest Princess", artistName: "Chappell Roan", imageUrl: null },
  { id: "al-radical", category: "album", name: "Radical Optimism", artistName: "Dua Lipa", imageUrl: null },
  { id: "al-vicio", category: "album", name: "Vício Inerente", artistName: "Marina Sena", imageUrl: null },
  { id: "al-homogenic", category: "album", name: "Homogenic", artistName: "Björk", imageUrl: null },
];

export const itemAliases: ItemAlias[] = [
  // A normalização já une "COWBOY CARTER" a "Cowboy Carter". O alias une o título
  // que o Last.fm também usou para o mesmo álbum, que só a mão reconhece.
  { normalizedName: "act ii cowboy carter", normalizedArtist: "beyonce", category: "album", itemId: "al-cowboy-carter" },
];
