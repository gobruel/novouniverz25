/**
 * Serviço de grupos. Simulado (Parte A) ou com o Supabase
 * (services/supabase-groups.ts), com a mesma interface: as telas não mudam.
 *
 * O recálculo do chart de rascunho a cada entrada é do motor (Parte B):
 * aqui a entrada só é registrada.
 */
import { MOCK_LATENCY_MS } from "@/data/fixtures/accounts";
import { getDb, updateDb } from "@/data/mock-store";
import { findGroupByInviteCode, getGroup, listGroupsForUser } from "@/data/repository";
import {
  adjustStartDate,
  canStartGroup,
  hasReachedGroupLimit,
  isActiveMember,
  isAdmin,
  joinBlock,
  nextFullWeekStart,
  slugify,
  weekIdFromStart,
  type JoinBlock,
} from "@/domain/group-rules";
import type { ChartSize, Group, JoinPolicy } from "@/domain/types";
import { isSupabaseMode } from "@/lib/supabase";
import { supabaseGroupService } from "./supabase-groups";

export interface CreateGroupInput {
  name: string;
  tagline?: string;
  /** Data escolhida; o serviço ajusta para a sexta-feira. */
  chosenStartDate: string;
  chartSize: ChartSize;
  policy: JoinPolicy;
}

export type InvitePreviewResult = { ok: true; group: Group; block: JoinBlock | null } | { ok: false; error: "invalid-invite" };
export type JoinResult =
  | { ok: true; group: Group; countsFromWeekStart?: string }
  | { ok: false; error: "invalid-invite" | JoinBlock };
export type CreateGroupResult = { ok: true; group: Group } | { ok: false; error: "group-limit" };
export type StartGroupResult = { ok: true; group: Group } | { ok: false; error: "not-allowed" };
export type AdminResult = { ok: true; group: Group } | { ok: false; error: "not-allowed" | "invalid" };
export type LeaveResult = { ok: true } | { ok: false; error: "not-member" | "admin-must-transfer" };
export type DeleteResult = { ok: true } | { ok: false; error: "not-allowed" | "name-mismatch" };

export interface GroupInfoInput {
  name: string;
  tagline?: string;
}

export interface GroupService {
  previewInvite(code: string, userId: string): Promise<InvitePreviewResult>;
  joinGroup(code: string, userId: string): Promise<JoinResult>;
  createGroup(input: CreateGroupInput, userId: string): Promise<CreateGroupResult>;
  startGroup(groupId: string, userId: string): Promise<StartGroupResult>;
  /** Administrador: nome e tagline. */
  updateInfo(groupId: string, input: GroupInfoInput, userId: string): Promise<AdminResult>;
  /** Administrador: interruptor de novas entradas. */
  setEntriesOpen(groupId: string, open: boolean, userId: string): Promise<AdminResult>;
  /** Administrador passa a administração para outro membro ativo e vira membro comum. */
  transferAdmin(groupId: string, toUserId: string, userId: string): Promise<AdminResult>;
  /** Membro sai. O administrador precisa transferir antes (ou excluir o grupo). */
  leaveGroup(groupId: string, userId: string): Promise<LeaveResult>;
  /**
   * Administrador remove um membro (decidido em 27/11/2026): funciona como uma saída.
   * As semanas fechadas ficam intactas e a pessoa some das próximas.
   */
  removeMember(groupId: string, memberId: string, userId: string): Promise<AdminResult>;
  /** Administrador exclui o grupo; a confirmação forte pede o nome do grupo. */
  deleteGroup(groupId: string, typedName: string, userId: string): Promise<DeleteResult>;
}

const wait = () => new Promise((r) => setTimeout(r, MOCK_LATENCY_MS));

function replaceGroup(next: Group) {
  updateDb((db) => ({ ...db, groups: db.groups.map((g) => (g.id === next.id ? next : g)) }));
}

function newInviteCode(name: string) {
  const prefix = (slugify(name).replace(/-/g, "").toUpperCase() + "GRUP").slice(0, 4);
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let code: string;
  do {
    const suffix = Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
    code = `${prefix}-${suffix}`;
  } while (findGroupByInviteCode(code));
  return code;
}

function uniqueSlug(name: string) {
  const base = slugify(name);
  const taken = new Set(getDb().groups.map((g) => g.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

export const mockGroupService: GroupService = {
  async previewInvite(code, userId) {
    await wait();
    const group = findGroupByInviteCode(code);
    if (!group) return { ok: false, error: "invalid-invite" };
    return { ok: true, group, block: joinBlock(group, userId, listGroupsForUser(userId).length) };
  },

  async joinGroup(code, userId) {
    await wait();
    const group = findGroupByInviteCode(code);
    if (!group) return { ok: false, error: "invalid-invite" };
    const block = joinBlock(group, userId, listGroupsForUser(userId).length);
    if (block) return { ok: false, error: block };

    const now = new Date();
    // Depois do início, conta a partir da próxima semana inteira.
    const countsFrom = group.status === "started" ? nextFullWeekStart(now) : undefined;
    const next: Group = {
      ...group,
      memberships: [
        ...group.memberships.filter((m) => m.userId !== userId),
        {
          userId,
          role: "member",
          joinedAt: now.toISOString(),
          ...(countsFrom ? { countsFromWeekId: weekIdFromStart(countsFrom) } : {}),
        },
      ],
    };
    replaceGroup(next);
    return { ok: true, group: next, countsFromWeekStart: countsFrom };
  },

  async createGroup(input, userId) {
    await wait();
    if (hasReachedGroupLimit(listGroupsForUser(userId).length)) return { ok: false, error: "group-limit" };
    const now = new Date().toISOString();
    const group: Group = {
      id: `g-${Date.now().toString(36)}`,
      name: input.name.trim(),
      tagline: input.tagline?.trim() || undefined,
      slug: uniqueSlug(input.name),
      createdAt: now,
      startDate: adjustStartDate(input.chosenStartDate).date,
      chartSize: input.chartSize,
      policy: input.policy,
      status: "draft",
      entriesOpen: true,
      inviteCode: newInviteCode(input.name),
      // Quem cria entra como administrador (regras › Ciclo de vida do grupo).
      memberships: [{ userId, role: "admin", joinedAt: now }],
    };
    updateDb((db) => ({
      ...db,
      groups: [...db.groups, group],
      session: { ...db.session, primaryGroupByUser: { ...db.session.primaryGroupByUser, [userId]: group.id } },
    }));
    return { ok: true, group };
  },

  async startGroup(groupId, userId) {
    await wait();
    const group = getGroup(groupId);
    if (!group || !canStartGroup(group, userId)) return { ok: false, error: "not-allowed" };
    const next: Group = { ...group, status: "started", startedAt: new Date().toISOString() };
    replaceGroup(next);
    return { ok: true, group: next };
  },

  async updateInfo(groupId, input, userId) {
    await wait();
    const group = getGroup(groupId);
    if (!group || !isAdmin(group, userId)) return { ok: false, error: "not-allowed" };
    const name = input.name.trim();
    if (!name) return { ok: false, error: "invalid" };
    const next: Group = { ...group, name, tagline: input.tagline?.trim() || undefined };
    replaceGroup(next);
    return { ok: true, group: next };
  },

  async setEntriesOpen(groupId, open, userId) {
    await wait();
    const group = getGroup(groupId);
    if (!group || !isAdmin(group, userId)) return { ok: false, error: "not-allowed" };
    const next: Group = { ...group, entriesOpen: open };
    replaceGroup(next);
    return { ok: true, group: next };
  },

  async transferAdmin(groupId, toUserId, userId) {
    await wait();
    const group = getGroup(groupId);
    if (!group || !isAdmin(group, userId)) return { ok: false, error: "not-allowed" };
    if (toUserId === userId || !isActiveMember(group, toUserId)) return { ok: false, error: "invalid" };
    const next: Group = {
      ...group,
      memberships: group.memberships.map((m) => {
        if (m.leftAt) return m;
        if (m.userId === toUserId) return { ...m, role: "admin" };
        if (m.userId === userId) return { ...m, role: "member" };
        return m;
      }),
    };
    replaceGroup(next);
    return { ok: true, group: next };
  },

  async leaveGroup(groupId, userId) {
    await wait();
    const group = getGroup(groupId);
    if (!group || !isActiveMember(group, userId)) return { ok: false, error: "not-member" };
    if (isAdmin(group, userId)) return { ok: false, error: "admin-must-transfer" };
    // As semanas fechadas ficam intactas; a pessoa deixa de aparecer nas futuras.
    const now = new Date().toISOString();
    const next: Group = {
      ...group,
      memberships: group.memberships.map((m) => (m.userId === userId && !m.leftAt ? { ...m, leftAt: now } : m)),
    };
    replaceGroup(next);
    return { ok: true };
  },

  async removeMember(groupId, memberId, userId) {
    await wait();
    const group = getGroup(groupId);
    if (!group || !isAdmin(group, userId)) return { ok: false, error: "not-allowed" };
    if (memberId === userId || !isActiveMember(group, memberId)) return { ok: false, error: "invalid" };
    const now = new Date().toISOString();
    const next: Group = {
      ...group,
      memberships: group.memberships.map((m) => (m.userId === memberId && !m.leftAt ? { ...m, leftAt: now } : m)),
    };
    replaceGroup(next);
    return { ok: true, group: next };
  },

  async deleteGroup(groupId, typedName, userId) {
    await wait();
    const group = getGroup(groupId);
    if (!group || !isAdmin(group, userId)) return { ok: false, error: "not-allowed" };
    if (typedName.trim() !== group.name.trim()) return { ok: false, error: "name-mismatch" };
    // O aviso aos membros depende das notificações (Fase 3).
    updateDb((db) => ({ ...db, groups: db.groups.filter((g) => g.id !== groupId) }));
    return { ok: true };
  },
};

export const groupService: GroupService = isSupabaseMode ? supabaseGroupService : mockGroupService;
