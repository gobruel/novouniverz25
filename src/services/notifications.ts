/** Notificações: abrir o painel marca todas como lidas (regras › Social da Fase 3). */
import { fetchNotifications, markAllReadLocally } from "@/data/notifications";
import { supabase } from "@/lib/supabase";

export const notificationsService = {
  async markAllRead() {
    markAllReadLocally(new Date().toISOString());
    const { error } = await supabase().rpc("mark_notifications_read");
    // Se falhar, a próxima leitura devolve o estado real.
    if (error) await fetchNotifications();
  },
};
