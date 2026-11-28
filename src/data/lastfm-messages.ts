/**
 * Avisos da volta da autorização no Last.fm ("?lastfm=" na URL, posto por
 * /api/lastfm/callback). Textos provisórios até a revisão de textos.
 */
import type { AlertTone } from "@/components/ui/Alert";

export type LastfmReturn = "conectado" | "em-uso" | "negado" | "expirado" | "erro";

export const LASTFM_RETURN_MESSAGES: Record<LastfmReturn, { tone: AlertTone; text: string }> = {
  conectado: { tone: "success", text: "Last.fm conectado. Seu histórico entrou na fila de sincronização." },
  "em-uso": { tone: "error", text: "Esse perfil do Last.fm já está ligado a outra conta do UNIVER25." },
  negado: { tone: "warning", text: "A autorização no Last.fm não foi concluída. Você pode tentar de novo ou seguir sem ele e conectar depois." },
  expirado: { tone: "warning", text: "O pedido de autorização expirou. Clique em conectar de novo." },
  erro: { tone: "error", text: "Ops. Não conseguimos falar com o Last.fm. Tente novamente." },
};

export function parseLastfmReturn(value: string | null): LastfmReturn | null {
  return value && value in LASTFM_RETURN_MESSAGES ? (value as LastfmReturn) : null;
}
