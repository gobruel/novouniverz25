/**
 * Avisos da volta da autorização no Last.fm ("?lastfm=" na URL, posto por
 * /api/lastfm/callback). Textos provisórios até a revisão de textos.
 */
import type { AlertTone } from "@/components/ui/Alert";

export type LastfmReturn = "conectado" | "em-uso" | "negado" | "expirado" | "erro" | "pro";

export const LASTFM_RETURN_MESSAGES: Record<LastfmReturn, { tone: AlertTone; text: string }> = {
  conectado: { tone: "success", text: "Last.fm conectado. Seu histórico entrou na fila de sincronização." },
  "em-uso": { tone: "error", text: "Esse perfil do Last.fm já está ligado a outra conta do UNIVER25." },
  negado: { tone: "warning", text: "A autorização no Last.fm não foi concluída. Você pode tentar de novo ou seguir sem ele e conectar depois." },
  expirado: { tone: "warning", text: "O pedido de autorização expirou. Clique em conectar de novo." },
  pro: { tone: "warning", text: "O Last.fm está bloqueando a leitura de perfis desde 01/12. A conexão fica guardada e o histórico entra assim que liberarem." },
  erro: { tone: "error", text: "Ops. Não conseguimos falar com o Last.fm. Tente novamente." },
};

export function parseLastfmReturn(value: string | null): LastfmReturn | null {
  return value && value in LASTFM_RETURN_MESSAGES ? (value as LastfmReturn) : null;
}

/**
 * Aviso fixo do serviço (faixa abaixo do cabeçalho). Desde 01/12/2026 o Last.fm
 * responde "Pro Required" (erro 33) às leituras com chave gratuita; a sincronização
 * está parada (LASTFM_SYNC_PAUSED). Desligar (active: false) quando voltar.
 */
export const LASTFM_SERVICE_NOTICE = {
  active: true,
  text: "O Last.fm mudou as regras da API em 01/12 e a sincronização está pausada. Os charts voltam a atualizar assim que o acesso for liberado.",
} as const;

/** Status da conexão enquanto a sincronização está parada (LASTFM_SYNC_PAUSED). */
export const LASTFM_PAUSED_STATUS = "Sincronização pausada: o Last.fm passou a cobrar pelo acesso aos dados. Os charts voltam quando o acesso for liberado.";
