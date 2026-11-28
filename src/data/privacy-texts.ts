/** Textos do convite para grupo e da Configuração › Privacidade (lote A da Fase 3). */
import { GROUP_INVITATIONS, LIMITS } from "@/domain/constants";
import type { FriendRequestsFrom, GroupInvitesFrom, InvitationBlock, InviteError } from "@/domain/privacy-rules";

/** Resposta ao convidar pelo @ (o bloqueio aparece como "não encontrado": é silencioso). */
export const INVITE_ERROR_TEXT: Record<InviteError, string> = {
  "not-found": "Não encontramos esse @. Confira se está completo.",
  self: "Esse @ é o seu.",
  "already-member": "Essa pessoa já está no grupo.",
  "already-invited": `Essa pessoa já tem um convite deste grupo (vale ${GROUP_INVITATIONS.validDays} dias).`,
  privacy: "Essa pessoa só recebe convites de amigos.",
  "entries-closed": "As entradas estão fechadas.",
  "group-full": `O grupo chegou ao limite de ${LIMITS.maxMembersPerGroup} membros.`,
  "not-allowed": "Só membros do grupo podem convidar.",
  network: "Ops. Não deu para convidar. Tente de novo.",
};

/** Por que um convite recebido não pode ser aceito agora (no aviso do sino). */
export const INVITATION_BLOCK_TEXT: Record<InvitationBlock, string> = {
  expired: "Convite expirado.",
  "already-member": "Você já está no grupo.",
  "group-limit": `Você já está em ${LIMITS.maxGroupsPerUser} grupos, o limite.`,
  "entries-closed": "As entradas do grupo estão fechadas agora.",
  "group-full": "O grupo está lotado.",
};

export const FRIEND_REQUEST_OPTIONS: { value: FriendRequestsFrom; label: string }[] = [
  { value: "everyone", label: "Todos" },
  { value: "shared-groups", label: "Só dos meus grupos" },
];

export const GROUP_INVITE_OPTIONS: { value: GroupInvitesFrom; label: string }[] = [
  { value: "everyone", label: "Todos" },
  { value: "friends", label: "Só amigos" },
];
