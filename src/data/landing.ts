/**
 * Conteúdo da Landing page (home.jpeg).
 * Textos dos tópicos 2 e 3 não existem no Figma: são provisórios,
 * escritos a partir das regras decididas, e precisam de revisão.
 */
import type { Category, Movement, MusicItem } from "@/domain/types";

/** Itens e pessoas da demonstração da Landing (ilustrativos; não mostram dados de ninguém). */
const DEMO_ITEMS: MusicItem[] = [
  { id: "a-madonna", category: "artist", name: "Madonna", imageUrl: null },
  { id: "a-charli", category: "artist", name: "Charli xcx", imageUrl: null },
  { id: "a-glee", category: "artist", name: "Glee Cast", imageUrl: null },
  { id: "a-kaya", category: "artist", name: "Kaya Conky", imageUrl: null },
  { id: "t-360", category: "track", name: "360", artistName: "Charli xcx", imageUrl: null },
  { id: "al-brat", category: "album", name: "BRAT", artistName: "Charli xcx", imageUrl: null },
];
const DEMO_USERS = [
  { id: "d-1", displayName: "Gabriel", avatarColor: "#f2552c" },
  { id: "d-2", displayName: "Solange", avatarColor: "#f7c6d9" },
  { id: "d-3", displayName: "Theo", avatarColor: "#bdebc9" },
  { id: "d-4", displayName: "Lia", avatarColor: "#fbe7a5" },
];

export const demoItem = (id: string) => DEMO_ITEMS.find((i) => i.id === id);
export const demoUser = (id: string) => DEMO_USERS.find((u) => u.id === id);

export const hero = {
  titleParts: [
    { text: "A ", highlight: null },
    { text: "história", highlight: "green" },
    { text: " do seu grupo também é feita de ", highlight: null },
    { text: "música", highlight: "purple" },
  ] as const,
  subtitle:
    "Semana após semana, o UNIVER25 transforma reproduções em um chart que revela o que realmente esteve em alta entre vocês.",
  primaryCta: { label: "Criar meu grupo", href: "/cadastro" },
  secondaryCta: { label: "Ver como funciona", href: "#como-funciona" },
};

export type HowItWorksTopic = {
  id: "top" | "history" | "winner";
  title: string;
  body: string;
  /** true quando o texto não veio do Figma. */
  provisionalCopy?: boolean;
};

export const howItWorks = {
  eyebrow: "Música em grupo",
  titleLine1: "Vocês ouviram.",
  titleLine2: "Agora virou ",
  titleHighlight: "chart.",
  topics: [
    {
      id: "top",
      title: "Cada semana tem o seu top.",
      body: "O chart é gerado automaticamente a partir do que cada integrante ouviu. Artistas, músicas e álbuns, organizados por semana, sem interferência manual.",
    },
    {
      id: "history",
      title: "Dá pra voltar e ver.",
      body: "Toda semana fechada fica guardada. Navegue pelo histórico e veja o que subiu, o que caiu e o que voltou ao chart.",
      provisionalCopy: true,
    },
    {
      id: "winner",
      title: "Quem dominou essa semana?",
      body: "Cada posição no top 25 de cada integrante vale pontos. A soma do grupo decide quem fica no topo.",
      provisionalCopy: true,
    },
  ] satisfies HowItWorksTopic[],
  bottomCtas: {
    primary: { label: "Começar agora – é grátis", href: "/cadastro" },
    secondary: { label: "Já tenho conta", href: "/entrar" },
  },
};

/** Dados de demonstração das prévias (ilustrativos, não são um chart real). */
export const demoPreview = {
  groupName: "Univerzais",
  groupTagline: "Tudo o que tocou nas calls",
  weekNumber: 78,
  weekRange: "03 de jul – 09 de jul",
  stats: { weeks: 78, playsPerWeek: 1058 },
  memberIds: DEMO_USERS.map((u) => u.id),
  rows: [
    { itemId: "a-madonna", position: 1, movement: "up" as Movement, delta: 6, plays: 68, points: 81 },
    { itemId: "a-charli", position: 2, movement: "up" as Movement, delta: 6, plays: 31, points: 53 },
    { itemId: "a-glee", position: 3, movement: "re-entry" as Movement, plays: 121, points: 49 },
    { itemId: "a-kaya", position: 4, movement: "new" as Movement, plays: 54, points: 48 },
  ],
  weekTops: [
    { label: "Top Artista", itemId: "a-madonna", category: "artist" },
    { label: "Top Música", itemId: "t-360", category: "track" },
    { label: "Top Álbum", itemId: "al-brat", category: "album" },
  ] as { label: string; itemId: string; category: Category }[],
  /** Exemplo de Chart Run das regras: 5, 2, -, -, 1, -, 25, 24 */
  chartRun: { itemId: "a-charli", run: [5, 2, null, null, 1, null, 25, 24] as (number | null)[] },
};
