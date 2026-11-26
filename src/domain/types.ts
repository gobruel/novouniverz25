/**
 * Tipos de domínio do UNIVER25.
 * O formato segue o que será guardado a partir do Last.fm
 * (docs/regras-do-univer25.md › Armazenamento): ranking semanal de cada
 * usuário, até 25 posições por categoria. Scrobbles brutos não existem aqui.
 */
import type { CHART_SIZES } from "./constants";

export type Category = "artist" | "track" | "album";
export type ChartSize = (typeof CHART_SIZES)[number];

export type Movement = "new" | "re-entry" | "up" | "down" | "same";

// ---------- Usuários e Last.fm ----------

export type LastfmConnection =
  | { status: "disconnected" }
  | { status: "syncing"; username: string; lastSyncAt?: string }
  | { status: "connected"; username: string; lastSyncAt: string }
  | {
      status: "error";
      username: string;
      lastSyncAt?: string;
      /** temporária: há nova tentativa automática; permanente: o usuário precisa corrigir. */
      failure: "temporary" | "permanent";
      message: string;
    };

export interface User {
  id: string;
  displayName: string;
  handle: string;
  /** Cor de fundo do avatar (paleta dos avatares do Figma). */
  avatarColor: string;
  avatarUrl?: string | null;
  lastfm: LastfmConnection;
  /** Conta apagada: aparece como "Usuário removido". */
  removed?: boolean;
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

/** Une nomes diferentes ao mesmo item (sem tela na v1). */
export interface ItemAlias {
  normalizedName: string;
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
}

// ---------- Chart do grupo ----------

export interface ChartListener {
  userId: string;
  plays: number;
}

export interface GroupChartEntry {
  itemId: string;
  position: number;
  points: number;
  plays: number;
  movement: Movement;
  /** Diferença de posições para up/down. */
  delta?: number;
  peak: number;
  weeksOnChart: number;
  /** Só membros com o item no top 25, por plays decrescentes. */
  listeners: ChartListener[];
  /** Histórico de posições; null = fora do chart ("-"). */
  chartRun: (number | null)[];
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
  /** Resultado escrito à mão na fixture até o motor (Parte B). */
  provisional: boolean;
  entries: GroupChartEntry[];
  stats: WeekStats;
  /** Membros que fecharam a semana sem dados (0 pontos e aviso). */
  unavailableUserIds: string[];
}
