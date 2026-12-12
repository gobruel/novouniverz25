"use client";

/**
 * Notificações da pessoa logada: lidas pelo banco (list_notifications) ao abrir
 * a página e a cada NOTIFICATIONS.pollSeconds, só com a aba visível. Fica fora do
 * banco em memória principal para não reler tudo a cada minuto.
 */
import { useEffect, useSyncExternalStore } from "react";
import { NOTIFICATIONS } from "@/domain/constants";
import type { AppNotification } from "@/domain/notification-rules";
import { formatWeekRange } from "@/lib/format";
import { weekFromFriday } from "@/domain/week-calendar";
import { supabase } from "@/lib/supabase";

export type NotificationsState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; list: AppNotification[] };

let state: NotificationsState = { status: "loading" };
const listeners = new Set<() => void>();

function set(next: NotificationsState) {
  state = next;
  listeners.forEach((l) => l());
}

let inFlight: Promise<void> | null = null;
let again = false;

/**
 * Relê a lista. Com uma leitura em andamento: `join` (abrir a página, releitura
 * periódica) aproveita a que já está indo; sem `join` (aviso novo, ação), lê mais
 * uma vez quando ela terminar.
 */
export function fetchNotifications({ join = false }: { join?: boolean } = {}): Promise<void> {
  if (inFlight) {
    if (!join) again = true;
    return inFlight;
  }
  inFlight = (async () => {
    do {
      again = false;
      await readOnce();
    } while (again);
    inFlight = null;
  })();
  return inFlight;
}

async function readOnce() {
  const { data, error } = await supabase().rpc("list_notifications", { p_limit: NOTIFICATIONS.shown });
  // Erro numa releitura não apaga a lista que já está na tela.
  if (error) {
    if (state.status !== "ready") set({ status: "error" });
    return;
  }
  set({ status: "ready", list: (data ?? []) as AppNotification[] });
}

/** Marca tudo como lido na tela (o banco é atualizado pelo serviço). */
export function markAllReadLocally(at: string) {
  if (state.status !== "ready") return;
  set({ status: "ready", list: state.list.map((n) => (n.readAt ? n : { ...n, readAt: at })) });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const LOADING: NotificationsState = { status: "loading" };

/**
 * Tempo real (09/12/2026): escuta as notificações novas da pessoa pelo Supabase
 * Realtime e relê a lista na hora. A releitura periódica fica como reserva.
 */
function listenRealtime(): () => void {
  let channel: ReturnType<ReturnType<typeof supabase>["channel"]> | null = null;
  let stopped = false;
  void supabase()
    .auth.getSession()
    .then(({ data }) => {
      const userId = data.session?.user.id;
      if (stopped || !userId) return;
      channel = supabase()
        .channel(`sino:${userId}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, () => {
          void fetchNotifications();
        })
        .subscribe();
    });
  return () => {
    stopped = true;
    if (channel) void supabase().removeChannel(channel);
  };
}

/** Lê ao montar, ouve em tempo real e relê a cada minuto enquanto a aba está visível. */
export function useNotifications(): NotificationsState {
  useEffect(() => {
    void fetchNotifications({ join: true });
    const stopRealtime = listenRealtime();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void fetchNotifications({ join: true });
    }, NOTIFICATIONS.pollSeconds * 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void fetchNotifications({ join: true });
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopRealtime();
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return useSyncExternalStore(subscribe, () => state, () => LOADING);
}

// ---------- Textos ----------

/** Texto de cada aviso (quem agiu em destaque fica a cargo da tela). */
export function notificationText(n: AppNotification): { lead: string; rest: string } {
  const who = n.actor?.displayName ?? "Usuário removido";
  switch (n.kind) {
    case "friend-request":
      return { lead: who, rest: " quer ser seu amigo." };
    case "friend-accepted":
      return { lead: who, rest: " aceitou seu pedido de amizade." };
    case "mention":
      return n.mention?.on === "comment"
        ? { lead: who, rest: ` mencionou você num comentário em “${n.mention.itemName}” (${n.group?.name ?? "grupo apagado"}).` }
        : { lead: who, rest: ` mencionou você no Feed de ${n.group?.name ?? "um grupo apagado"}.` };
    case "group-invite":
      return { lead: who, rest: ` convidou você para o grupo ${n.group?.name ?? "apagado"}.` };
    case "special-chart":
      return { lead: n.group?.name ?? "Um grupo apagado", rest: `: saiu o chart especial ${specialName(n.period)}.` };
    case "chart-closed": {
      const week = n.week ? weekFromFriday(n.week) : null;
      const range = week ? ` (${formatWeekRange(week.start, week.end)})` : "";
      return { lead: n.group?.name ?? "Um grupo apagado", rest: `: o chart da semana${range} fechou.` };
    }
  }
}

const MONTH_NAMES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** "de novembro de 2026", "do meio do ano de 2026", "do fim de ano de 2026". */
export function specialName(period: string | null | undefined): string {
  const m = period?.match(/^mensal-(\d{4})-(\d{2})$/);
  if (m) return `de ${MONTH_NAMES[Number(m[2]) - 1]} de ${m[1]}`;
  const y = period?.match(/^(meio-do-ano|fim-de-ano)-(\d{4})$/);
  if (y) return `${y[1] === "meio-do-ano" ? "do meio do ano" : "do fim de ano"} de ${y[2]}`;
  return "";
}
