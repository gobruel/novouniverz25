/** Textos do Feed, dos comentários e da atividade (Fase 3, lote B). */
import { FEED_LIMITS } from "@/domain/constants";
import type { ActivityEvent } from "./feed";
import type { FeedError } from "@/services/feed";

export const FEED_ERROR_TEXT: Record<FeedError, string> = {
  empty: "Escreva alguma coisa antes de enviar.",
  "too-long": "Passou do limite de caracteres.",
  "not-member": "Só membros do grupo podem fazer isso.",
  "not-allowed": "Você não pode mudar isto.",
  "invalid-spotify": "Use um link do open.spotify.com (música, álbum, artista ou playlist).",
  "invalid-attachment": "Não deu para anexar esse item.",
  network: "Ops. Não deu para enviar. Tente de novo.",
};

export const POST_HINT = `Até ${FEED_LIMITS.postMax} caracteres. Use @ para chamar alguém do grupo.`;

/** Etiqueta (as do Figma: Comentário, Conquista, Adição) e frase de cada evento. */
export function activityText(e: ActivityEvent): { tag: string; title: string; detail: string | null } {
  const who = e.actor && !e.actor.removed && e.actor.handle ? `@${e.actor.handle}` : "Usuário removido";
  switch (e.kind) {
    case "item-comment":
      return { tag: "Comentário", title: `${who} comentou “${e.item?.name ?? "um item"}”`, detail: e.comment ? `“${e.comment}”` : null };
    case "member-joined":
      return { tag: "Adição", title: `${who} entrou no grupo`, detail: null };
    case "member-left":
      return {
        tag: "Saída",
        title: e.detail === "removed" ? `O administrador removeu ${who} do grupo` : `${who} saiu do grupo`,
        detail: null,
      };
    case "chart-closed":
      return { tag: "Chart", title: "O chart da semana fechou", detail: null };
  }
}

/**
 * Números mostrados no card do item anexado, na ordem. Para incluir outra
 * estatística no futuro (pico, semanas no chart…), basta acrescentar aqui.
 */
export const ATTACHMENT_STATS: { key: "plays" | "points" | "peak" | "weeksOnChart"; label: string }[] = [
  { key: "plays", label: "Plays" },
  { key: "points", label: "Pontos" },
];

export const SPOTIFY_KIND_LABEL = { track: "Música", album: "Álbum", artist: "Artista", playlist: "Playlist" } as const;
