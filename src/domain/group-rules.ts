/**
 * Regras de grupo (docs/regras-do-univer25.md › Grupos e Ciclo de vida do grupo).
 * Funções puras, sem dependência de interface ou de fonte de dados.
 */
import { LIMITS, MIN_GROUP_START_DATE, WEEK_TIMEZONE } from "./constants";
import type { Group } from "./types";

const DAY_MS = 86_400_000;
const FRIDAY = 5;

function parseDay(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
function toDay(d: Date) {
  return d.toISOString().slice(0, 10);
}
function addDays(date: string, days: number) {
  return toDay(new Date(parseDay(date).getTime() + days * DAY_MS));
}

export interface AdjustedStartDate {
  /** Sempre uma sexta-feira, "AAAA-MM-DD". */
  date: string;
  /** A data escolhida não era sexta e foi movida. */
  adjusted: boolean;
  /** O ajuste caiu antes de 03/01/2025 e virou a primeira sexta permitida. */
  clampedToMin: boolean;
}

/**
 * Data inicial do grupo: a sexta-feira mais próxima.
 * Sexta mantém; sábado, domingo e segunda vão para a sexta anterior;
 * terça, quarta e quinta vão para a sexta seguinte. Nunca antes do mínimo.
 */
export function adjustStartDate(chosen: string): AdjustedStartDate {
  const weekday = parseDay(chosen).getUTCDay();
  const shift = { 5: 0, 6: -1, 0: -2, 1: -3, 2: 3, 3: 2, 4: 1 }[weekday] ?? 0;
  const friday = addDays(chosen, shift);
  if (friday < MIN_GROUP_START_DATE) return { date: MIN_GROUP_START_DATE, adjusted: true, clampedToMin: true };
  return { date: friday, adjusted: shift !== 0, clampedToMin: false };
}

/** "AAAA-MM-DD" de um instante no horário de Brasília. */
export function localDay(instant: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: WEEK_TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(instant);
  return parts; // en-CA já formata como AAAA-MM-DD
}

/** O grupo (ou a data escolhida) começa depois de hoje, no horário de Brasília. */
export function startsInFuture(startDate: string, now: Date): boolean {
  return startDate > localDay(now);
}

/**
 * Depois de iniciado, quem entra conta a partir da próxima semana inteira:
 * a primeira semana (sexta 00h, Brasília) que começar depois da entrada.
 * Devolve a sexta-feira, "AAAA-MM-DD".
 */
export function nextFullWeekStart(joinedAt: Date): string {
  const today = localDay(joinedAt);
  const weekday = parseDay(today).getUTCDay();
  const days = (FRIDAY - weekday + 7) % 7 || 7;
  return addDays(today, days);
}

/** Membros ativos (sem quem saiu). */
export function activeMembers(group: Group) {
  return group.memberships.filter((m) => !m.leftAt);
}

export function isActiveMember(group: Group, userId: string) {
  return activeMembers(group).some((m) => m.userId === userId);
}

export function isAdmin(group: Group, userId: string) {
  return activeMembers(group).some((m) => m.userId === userId && m.role === "admin");
}

export function isGroupFull(group: Group) {
  return activeMembers(group).length >= LIMITS.maxMembersPerGroup;
}

export type JoinBlock = "already-member" | "group-limit" | "entries-closed" | "group-full";

/** "Iniciar grupo": só o administrador, só em rascunho. */
export function canStartGroup(group: Group, userId: string) {
  return group.status === "draft" && isAdmin(group, userId);
}

/**
 * Aceita o código ("UNIV-7K2Q") ou o link do convite (".../convite/UNIV-7K2Q").
 * Devolve o código em maiúsculas, ou null se não houver nada reconhecível.
 */
export function parseInviteInput(input: string): string | null {
  const text = input.trim();
  if (!text) return null;
  const fromLink = text.match(/\/convite\/([A-Za-z0-9-]+)/);
  const code = (fromLink ? fromLink[1] : text).toUpperCase();
  return /^[A-Z0-9]{2,}(-[A-Z0-9]+)*$/.test(code) ? code : null;
}

