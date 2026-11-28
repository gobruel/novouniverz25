/**
 * Tipos de domínio do UNIVER25.
 * O formato segue o que será guardado a partir do Last.fm
 * (docs/regras-do-univer25.md › Armazenamento): ranking semanal de cada
 * usuário, até 25 posições por categoria. Scrobbles brutos não existem aqui.
 */
import type { CHART_SIZES } from "./constants";
import type { PreviewTop, PrivacySettings } from "./privacy-rules";

export type Category = "artist" | "track" | "album";
export type ChartSize = (typeof CHART_SIZES)[number];

export type Movement = "new" | "re-entry" | "up" | "down" | "same";

// ---------- Usuários e Last.fm ----------

export type LastfmConnection =
  | { status: "disconnected" }
  | {
      status: "syncing";
      username: string;
      lastSyncAt?: string;
      /** Na fila, esperando a vez (ainda sem progresso). */
      queued?: boolean;
      /** Semanas buscadas / semanas a buscar. */
      progress?: { done: number; total: number };
    }
  | { status: "connected"; username: string; lastSyncAt: string }
  | {
      status: "error";
      username: string;
      lastSyncAt?: string;
      /** temporária: há nova tentativa automática; permanente: o usuário precisa corrigir. */
      failure: "temporary" | "permanent";
      message: string;
      /** Falha temporária: quando o sistema tenta de novo sozinho. */
      nextRetryAt?: string;
      /** Última tentativa (o "Tentar novamente" respeita o intervalo mínimo a partir dela). */
      lastAttemptAt?: string;
      progress?: { done: number; total: number };
    };

export interface User {
  id: string;
  displayName: string;
  handle: string;
  /** Cor de fundo do avatar (paleta dos avatares do Figma). */
  avatarColor: string;
  avatarUrl?: string | null;
  /** Data de criação da conta ("Membro desde" no perfil). */
  memberSince?: string;
  /** E-mail da conta (só o próprio usuário vê, na Configuração). */
  email?: string;
  lastfm: LastfmConnection;
  /** Conta apagada: aparece como "Usuário removido". */
  removed?: boolean;
  /** Opções de privacidade que quem olha pode conhecer (ausente = o padrão). */
  privacy?: Partial<PrivacySettings>;
  /** Prévia pública: o #1 de cada categoria da última semana fechada, se a pessoa ligou. */
  previewTop?: PreviewTop | null;
}

// ---------- Itens musicais ----------

export interface MusicItem {
  /** ID interno, independente do nome. */
  id: string;
  category: Category;
  /** Nome da primeira aparição; nunca é alterado. */
  name: string;
  /** Para músicas e álbuns. */
  artistName?: string;
  mbid?: string;
  imageUrl?: string | null;
}

/** Liga um MBID ao item (um item pode ter vários: o Last.fm troca o MBID entre edições). */
export interface ItemMbidLink {
  mbid: string;
  category: Category;
  itemId: string;
}

/**
 * Une nomes diferentes ao mesmo item (sem tela na v1). Criado pelo sistema a cada
 * grafia nova reconhecida (por MBID) e, no futuro, à mão.
 */
export interface ItemAlias {
  normalizedName: string;
  /** Músicas e álbuns: artista normalizado (a chave é artista + título). */
  normalizedArtist?: string;
  category: Category;
  itemId: string;
}

// ---------- Semanas e rankings individuais ----------

export interface Week {
  id: string;
  /** Sexta 00h, horário de Brasília (ISO com offset). */
  start: string;
  /** Quinta 23h59, horário de Brasília. */
  end: string;
}

export interface UserRankingEntry {
  itemId: string;
  position: number; // 1..25
  plays: number;
}

export interface UserWeeklyRanking {
  userId: string;
  weekId: string;
  category: Category;
  entries: UserRankingEntry[];
}

// ---------- Grupos ----------

export type GroupRole = "admin" | "member";
export type GroupStatus = "draft" | "started";
/** Única política da v1, registrada para permitir outras no futuro. */
export type JoinPolicy = "next-full-week";

export interface Membership {
  userId: string;
  role: GroupRole;
  joinedAt: string;
  /** Entrada depois do início: conta a partir desta semana. */
  countsFromWeekId?: string;
  leftAt?: string;
}

export interface Group {
  id: string;
  name: string;
  tagline?: string;
  slug: string;
  createdAt: string;
  /** Sempre uma sexta-feira. */
  startDate: string;
  chartSize: ChartSize;
  policy: JoinPolicy;
  status: GroupStatus;
  startedAt?: string;
  entriesOpen: boolean;
  inviteCode: string;
  memberships: Membership[];
  /** Só na prévia do convite (quem não é membro não vê os membros, só quantos são). */
  memberCount?: number;
}

// ---------- Chart do grupo ----------

export interface ChartListener {
  userId: string;
  plays: number;
}

/** O que todo chart (do grupo ou pessoal) mostra de um item. */
export interface ChartEntry {
  itemId: string;
  position: number;
  plays: number;
  movement: Movement;
  /** Diferença de posições para up/down. */
  delta?: number;
  peak: number;
  weeksOnChart: number;
  /** Histórico de posições, da estreia até a semana exibida; null = fora do chart ("-"). */
  chartRun: (number | null)[];
}

export interface GroupChartEntry extends ChartEntry {
  points: number;
  /** Só membros com o item no top 25, por plays decrescentes. */
  listeners: ChartListener[];
}

export interface WeekStats {
  debuts: number;
  climbers: number;
  dropouts: number;
  /** Soma dos plays de todos os itens do ranking exibido (muda com a categoria e o tamanho do chart). */
  totalPlays: number;
}

export type GroupWeekStatus = "closed" | "closing";

export interface GroupWeekChart {
  groupId: string;
  weekId: string;
  category: Category;
  status: GroupWeekStatus;
  /** Resultado provisório (fora do motor). O motor sempre entrega false. */
  provisional: boolean;
  entries: GroupChartEntry[];
  stats: WeekStats;
  /** Membros que fecharam a semana sem dados (0 pontos). A tela não avisa: aparece nos plays (decidido em 27/11/2026). */
  unavailableUserIds: string[];
}

// ---------- Interação no item (Fase 3; na Parte A, só o visual) ----------

export interface ItemReaction {
  emoji: string;
  /** Nome da reação para leitores de tela. */
  label: string;
  count: number;
}

export interface ItemComment {
  id: string;
  userId: string;
  text: string;
  createdAt: string;
}

/** Reações e comentários de um item, num grupo, numa semana e numa categoria. */
export interface ItemInteraction {
  groupId: string;
  weekId: string;
  category: Category;
  itemId: string;
  reactions: ItemReaction[];
  comments: ItemComment[];
}

// ---------- Amizade ----------

/** Pedido + aceite (prioridades › Decisões da Parte A). */
export interface Friendship {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: "pending" | "accepted";
  createdAt: string;
  acceptedAt?: string;
}
