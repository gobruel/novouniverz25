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

/** Chama /api/sync/rotina sem esperar ela terminar (ela roda na própria chamada). */
export async function wakeSync(): Promise<void> {
  const base = process.env.APP_URL;
  const secret = cronSecret();
  if (!base || secret.length < 16) return;
  try {
    await fetch(new URL("/api/sync/rotina", base), {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}` },
      // Só o tempo de a chamada chegar; a rotina segue sozinha do outro lado.
      signal: AbortSignal.timeout(3_000),
    });
  } catch {
    // Tempo esgotado é o esperado (a rotina continua). Falha de rede: o agendador diário pega depois.
  }
}
