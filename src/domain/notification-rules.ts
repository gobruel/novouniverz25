/**
 * Notificações (regras › Social da Fase 3 › Notificações). Funções puras: o
 * banco cria e guarda; aqui só se decide para onde cada uma leva e o que falta ler.
 */
import type { InvitationBlock } from "./privacy-rules";
import type { Category } from "./types";
import { weekFromFriday } from "./week-calendar";

export type NotificationKind = "friend-request" | "friend-accepted" | "chart-closed" | "group-invite" | "mention" | "special-chart";

export interface NotificationActor {
  id: string;
  handle: string;
  displayName: string;
  avatarColor: string;
  avatarUrl: string | null;
}

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  createdAt: string;
  readAt: string | null;
  /** Sexta da semana (chart fechado). */
  week: string | null;
  /** Chart especial que saiu ("mensal-2026-11"). */
  period?: string | null;
  /** Quem agiu; null quando a conta foi apagada. */
  actor: NotificationActor | null;
  /** Grupo do aviso; null quando o grupo foi apagado. */
  group: { id: string; slug: string; name: string } | null;
  /** Convite para grupo: respondido pela própria notificação. */
  invitation?: { id: string; expiresAt: string; block: InvitationBlock | null } | null;
  /** @menção: num comentário de item (com o nome do item) ou num post do Feed. */
  mention?: { on: "comment"; category: Category; itemName: string } | { on: "post" } | null;
}

export function unreadCount(list: AppNotification[]): number {
  return list.filter((n) => !n.readAt).length;
}

/** Para onde o aviso leva (null: não leva a lugar nenhum, ex.: grupo apagado). */
export function notificationHref(n: AppNotification): string | null {
  switch (n.kind) {
    case "friend-request":
      return "/perfil?aba=amigos";
    case "friend-accepted":
      return n.actor ? `/perfil/${encodeURIComponent(n.actor.handle)}` : "/perfil?aba=amigos";
    // O convite é respondido no próprio aviso (Aceitar/Recusar); o grupo só abre depois de entrar.
    case "group-invite":
      return null;
    // Menção: o comentário abre a semana do chart; o post, o Feed.
    case "mention":
      if (!n.group) return null;
      if (n.mention?.on === "comment" && n.week) {
        const cat = n.mention.category === "artist" ? "" : `&categoria=${n.mention.category === "track" ? "musica" : "album"}`;
        return `/grupo/${n.group.slug}?semana=${weekFromFriday(n.week).id}${cat}`;
      }
      return `/grupo/${n.group.slug}?aba=feed`;
    case "special-chart":
      if (!n.group) return null;
      return n.period ? `/grupo/${n.group.slug}?especial=${n.period}` : `/grupo/${n.group.slug}`;
    case "chart-closed":
      if (!n.group) return null;
      return n.week ? `/grupo/${n.group.slug}?semana=${weekFromFriday(n.week).id}` : `/grupo/${n.group.slug}`;
  }
}

/** "agora", "há 5 min", "há 3 h", "há 2 dias" (o painel do Feed do Figma usa "há 2h"). */
export function timeAgo(iso: string, now: Date): string {
  const minutes = Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return "agora";
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "há 1 dia" : `há ${days} dias`;
}
