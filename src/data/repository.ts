/**
 * Acesso aos dados. As telas usam estas funções, nunca a fixture direto.
 * Na Fase 2 a implementação troca para Supabase sem mudar as assinaturas.
 */
import type { Group, MusicItem, User, Week } from "@/domain/types";
import { groups } from "./fixtures/groups";
import { items } from "./fixtures/items";
import { users } from "./fixtures/users";
import { weeks } from "./fixtures/weeks";

export function getUser(id: string): User | undefined {
  return users.find((u) => u.id === id);
}

export function listUsers(): User[] {
  return users;
}

export function getGroup(id: string): Group | undefined {
  return groups.find((g) => g.id === id);
}

/** Grupos em que o usuário participa (sem os que ele já deixou). */
export function listGroupsForUser(userId: string): Group[] {
  return groups.filter((g) => g.memberships.some((m) => m.userId === userId && !m.leftAt));
}

export function getItem(id: string): MusicItem | undefined {
  return items.find((i) => i.id === id);
}

/** Semanas fechadas desde a data inicial do grupo, da mais antiga para a mais recente. */
export function listWeeksForGroup(group: Group): Week[] {
  return weeks.filter((w) => w.start.slice(0, 10) >= group.startDate);
}
