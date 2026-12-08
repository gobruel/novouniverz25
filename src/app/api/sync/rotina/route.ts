/**
 * Rotina semanal do Last.fm. Quem chama: o agendador da Vercel uma vez por
 * dia (vercel.json, perto da 00h05 de Brasília; na sexta, abre a semana) e o
 * próprio app sob demanda (conectar o Last.fm, "Tentar novamente", a tela
 * enquanto sincroniza). Se a fila não esvaziar no limite de tempo (ou sobrar
 * artista sem gênero), chama a si mesma de novo até acabar.
 * Responde na hora (202) e trabalha depois da resposta (after), até o limite
 * da função: quem chama não precisa esperar nem cortar a chamada.
 * Idempotente: abre a semana que acabou, processa a fila, procura fotos,
 * aplica o prazo de 48 h, grava e congela os charts e fecha a semana.
 * Protegida por "Authorization: Bearer <CRON_SECRET>" (ou SYNC_CRON_SECRET).
 */
import { timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { LASTFM_SYNC_PAUSED } from "@/domain/constants";
import { routineConfigured, runRoutineRound } from "@/server/sync/routine-round";
import { cronSecret, wakeSync } from "@/server/sync/trigger";

export const maxDuration = 300;

function authorized(request: Request): boolean {
  const secret = cronSecret();
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (secret.length < 16 || given.length !== secret.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(secret));
}

async function round() {
  try {
    const report = await runRoutineRound();
    console.log(`[rotina] ${JSON.stringify(report)}`);
    // Acabou o tempo com trabalho na fila ou artista sem gênero: mais uma rodada, até acabar.
    if (report.more) await wakeSync();
  } catch (e) {
    console.error(`[rotina] falhou: ${e instanceof Error ? e.message : String(e)}`);
  }
}

async function handle(request: Request) {
  if (!authorized(request)) return Response.json({ error: "not-authorized" }, { status: 401 });
  if (!routineConfigured()) return Response.json({ error: "not-configured" }, { status: 503 });
  if (LASTFM_SYNC_PAUSED) return Response.json({ paused: true }, { status: 200, headers: { "Cache-Control": "no-store" } });
  after(round);
  return Response.json({ accepted: true }, { status: 202, headers: { "Cache-Control": "no-store" } });
}

export const GET = handle;
export const POST = handle;
