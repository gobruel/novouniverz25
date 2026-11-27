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
export const MIN_AGE = 13;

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

/** Conta apagada: dados pessoais removidos em até 30 dias (regras › Privacidade e exclusão). */
export const ACCOUNT_DELETION_DAYS = 30;
