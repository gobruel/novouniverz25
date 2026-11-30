import "server-only";
/**
 * Acorda a rotina do Last.fm sob demanda (sem agendador a cada poucos minutos):
 * depois de conectar o Last.fm, do "Tentar novamente" e quando uma rodada não
 * esvaziou a fila no limite de tempo. Uma vez por dia, o agendador da Vercel
 * chama a mesma rota (vercel.json).
 */

/** Segredo da rota da rotina: CRON_SECRET (o nome que o agendador da Vercel envia) ou SYNC_CRON_SECRET. */
export function cronSecret(): string {
  return process.env.CRON_SECRET || process.env.SYNC_CRON_SECRET || "";
}

/**
 * Chama /api/sync/rotina e espera só o "aceito" (202): a rotina responde na hora
 * e trabalha depois da resposta. Antes a chamada era cortada em 3 s, e o corte
 * podia derrubar a rodada do outro lado.
 */
export async function wakeSync(): Promise<void> {
  const base = process.env.APP_URL;
  const secret = cronSecret();
  if (!base || secret.length < 16) {
    console.warn("[acordar] sem APP_URL ou CRON_SECRET");
    return;
  }
  try {
    const res = await fetch(new URL("/api/sync/rotina", base), {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(20_000),
    });
    if (res.status !== 202) console.warn(`[acordar] rotina respondeu ${res.status}`);
  } catch (e) {
    // Falha de rede: a tela acorda de novo em 2 min e o agendador diário pega depois.
    console.warn(`[acordar] falhou: ${e instanceof Error ? e.message : String(e)}`);
  }
}
