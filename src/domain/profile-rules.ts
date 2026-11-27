/**
 * Validação do "Editar perfil" e regra de exclusão de conta.
 * Os limites de nome e @usuário são provisórios (passagem.md › Perfil):
 * confirmar antes da Fase 2.
 */
import { PROFILE_LIMITS } from "./constants";
import { activeMembers, isAdmin } from "./group-rules";
import type { Group } from "./types";

export function validateDisplayName(name: string): string | null {
  const n = name.trim();
  if (!n) return "Digite um nome.";
  if (n.length > PROFILE_LIMITS.displayNameMax) return `Use até ${PROFILE_LIMITS.displayNameMax} caracteres.`;
  return null;
}

/** Normaliza o @usuário digitado: sem "@" inicial, minúsculas, sem espaços nas pontas. */
export function normalizeHandle(handle: string): string {
  return handle.trim().replace(/^@+/, "").toLowerCase();
}

export function validateHandle(handle: string, takenBy: (handle: string) => boolean): string | null {
  const h = normalizeHandle(handle);
  if (h.length < PROFILE_LIMITS.handleMin || h.length > PROFILE_LIMITS.handleMax) {
    return `Use de ${PROFILE_LIMITS.handleMin} a ${PROFILE_LIMITS.handleMax} caracteres.`;
  }
  if (!/^[a-z0-9._]+$/.test(h)) return "Use só letras sem acento, números, ponto e sublinhado.";
  if (takenBy(h)) return "Esse @usuário já está em uso.";
  return null;
}

/**
 * Antes de apagar a conta, quem administra um grupo com outros membros
 * precisa transferir a administração (mesma regra de "Sair do grupo").
 * Grupos em que a pessoa é a única participante são apagados junto.
 */
export function groupsBlockingAccountDeletion(groups: Group[], userId: string): Group[] {
  return groups.filter((g) => isAdmin(g, userId) && activeMembers(g).some((m) => m.userId !== userId));
}

/**
 * @ sugerido a partir do usuário do Last.fm (cadastro › "Seu perfil", decidido em 27/11/2026).
 * O Last.fm aceita letras, números, "_" e "-"; aqui o "-" vira "_", tudo em minúsculas,
 * cortado no máximo e completado com "_" se ficar curto. A pessoa pode trocar.
 */
export function suggestHandleFromLastfm(username: string): string {
  const base = username
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/-/g, "_")
    .replace(/[^a-z0-9._]/g, "")
    .slice(0, PROFILE_LIMITS.handleMax);
  return base.padEnd(PROFILE_LIMITS.handleMin, "_");
}
