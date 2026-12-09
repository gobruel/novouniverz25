/**
 * Constantes de regra do UNIVER25 (docs/regras-do-univer25.md).
 * Valores configuráveis ficam aqui, em um lugar só.
 */
export const LIMITS = {
  /** Até 20 membros por grupo. */
  maxMembersPerGroup: 20,
  /** Até 5 grupos por usuário (inclui os que ele criou). */
  maxGroupsPerUser: 5,
  /** O ranking individual tem até 25 posições por categoria. */
  individualRankingSize: 25,
} as const;

/** Idade mínima declarada no cadastro. */
export const MIN_AGE = 18;

/** Figma (cadastro): "Use 8 ou mais caracteres." */
export const PASSWORD_MIN_LENGTH = 8;

/** Tamanhos de chart do grupo permitidos, definidos na criação. */
export const CHART_SIZES = [10, 15, 25] as const;

/** Data inicial mínima: primeira sexta-feira de 2025. */
export const MIN_GROUP_START_DATE = "2025-01-03";

/** Fuso usado para semanas e fechamento. */
export const WEEK_TIMEZONE = "America/Sao_Paulo";

export const DRAFT_INACTIVITY = {
  warnAfterDays: 30,
  deleteAfterDays: 90,
  deleteNoticeDays: 7,
} as const;

export const SYNC = {
  /** Depois desse prazo o chart fecha com o membro em "dados indisponíveis". */
  unavailableAfterHours: 48,
} as const;

/** Editar perfil: limites provisórios, a confirmar (passagem.md › Perfil). */
export const PROFILE_LIMITS = {
  displayNameMax: 40,
  handleMin: 3,
  handleMax: 20,
} as const;

/** Denúncias (Fase 3): limite por pessoa a cada 24 h, contra abuso, e tamanho do texto. O banco usa os mesmos, em app_limits. */
export const REPORT_LIMITS = {
  perDay: 10,
  detailsMax: 500,
} as const;

/** Notificações (regras › Social da Fase 3): quantas o painel mostra, por quanto tempo ficam e até quantos dias depois do fim da semana o "chart fechado" avisa. O banco usa os mesmos, em app_limits. */
export const NOTIFICATIONS = {
  shown: 30,
  retentionDays: 90,
  chartClosedNotifyDays: 7,
  /** Reserva do tempo real (09/12/2026): o navegador também relê a cada 60 s. */
  pollSeconds: 60,
} as const;

/** Convite para grupo pela plataforma (regras › Social da Fase 3): vale 7 dias. O banco usa o mesmo, em app_limits. */
export const GROUP_INVITATIONS = {
  validDays: 7,
} as const;

/** Feed e comentários (regras › Social da Fase 3). O banco usa os mesmos, em app_limits. */
export const FEED_LIMITS = {
  /** Comentário no item do chart. */
  commentMax: 280,
  /** Post do Feed. */
  postMax: 500,
  /** Itens da coluna de atividade. */
  activityShown: 30,
  /** Posts por página ("Carregar mais"); 10 desde 01/12/2026. */
  pageSize: 10,
  /** Feed, atividade, comentários e reações abertos se releem sozinhos (09/12/2026), só com a aba visível. */
  refreshSeconds: 20,
} as const;

/** Conta apagada: dados pessoais removidos em até 30 dias (regras › Privacidade e exclusão). */
export const ACCOUNT_DELETION_DAYS = 30;

/**
 * Artistas combinados (regras › Identidade dos itens › Artistas combinados, 27/11/2026).
 * No ranking de artistas, o nome é cortado no primeiro marcador de participação.
 * "&", "X", "e", "and", "vs." e vírgula não separam.
 */
export const ARTIST_FEATURE_MARKERS = ["feat", "feat.", "ft", "ft.", "featuring", "part.", "participação"] as const;
/** Trechos entre parênteses ou colchetes com um destes também saem do nome do artista. */
export const ARTIST_BRACKET_MARKERS = [...ARTIST_FEATURE_MARKERS, "remix"] as const;

/**
 * Fila do Last.fm (regras › Last.fm › Sincronização › Ritmo da fila, 27/11/2026).
 * Ritmo constante para todo o sistema; no erro 29, a fila para e espera cada vez mais.
 */
/**
 * Sincronização do Last.fm parada (decidido em 08/12/2026): desde 01/12 toda leitura
 * pede Pro (erro 33). Com `true`, a rotina não roda: não abre nem fecha semanas e não
 * chama o Last.fm, para as semanas não fecharem vazias. Voltar a `false` com a chave nova.
 */
export const LASTFM_SYNC_PAUSED = true;

export const LASTFM_QUEUE = {
  requestsPerSecond: 2,
  rateLimitBackoffMinutes: [1, 2, 4, 8],
  /** Erro 33 ("Pro Required", desde 01/12/2026): a fila pausa e só tenta de novo depois disto. */
  proRequiredPauseMinutes: 360,
  /** Itens por página do histórico de scrobbles (máximo da API). */
  pageSize: 200,
} as const;

/**
 * Nova tentativa automática numa falha temporária (minutos depois de cada falha;
 * a última se repete). Valores propostos em 27/11/2026, em uso até revisão.
 */
/** Foto de artista (Deezer) é procurada de novo depois deste prazo (decidido em 27/11/2026). */
export const ARTIST_PHOTO_RENEW_DAYS = 90;

export const SYNC_RETRY = {
  scheduleMinutes: [5, 15, 60, 180, 360],
  /** "Tentar novamente": intervalo mínimo desde a última tentativa (o banco usa o mesmo, em app_limits). */
  manualMinMinutes: 5,
  /** Trabalho parado há mais que isso volta para a fila (mesmo valor em claim_sync_job). */
  staleJobMinutes: 15,
} as const;

/** Almanaque › Maiores estreias: só entram estreias com mais plays que isto (decidido em 08/12/2026). */
export const ALMANAC_DEBUT_MIN_PLAYS = 10;

/**
 * Conquistas (regras › Conquistas › Proposta de sistema, 08/12/2026): metas de cada nível
 * (Bronze, Prata, Ouro; uma meta só = marco). Números revistos na revisão geral.
 */
export const ACHIEVEMENT_GOALS = {
  debutou: [1],
  "primeiro-1": [1],
  hitmaker: [3, 10, 25],
  lock: [2, 4, 8],
  pak: [1, 3, 10],
  top10: [25, 100, 300],
  "voz-solo": [1, 5, 20],
  tendencia: [1, 5, 15],
  ecletico: [10, 15, 25],
  maratona: [500, 1000, 2000],
  presenca: [4, 12, 26],
  veterano: [10, 26, 52],
  "puxa-conversa": [5, 25, 75],
  comentarista: [10, 50, 150],
  querido: [10, 50, 200],
} as const satisfies Record<string, readonly number[]>;

export type AchievementId = keyof typeof ACHIEVEMENT_GOALS;

/** Pontos do ranking: [marco, Bronze, Prata, Ouro]. */
export const ACHIEVEMENT_POINTS = [1, 1, 2, 3] as const;
