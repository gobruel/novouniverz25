/**
 * Sessão: o grupo principal de cada pessoa (user_preferences). Quem está
 * logado vem do Supabase Auth.
 */
import { getDb, replaceDb } from "@/data/store";
import { refreshRemote } from "@/data/remote-store";
import { supabase } from "@/lib/supabase";

export function setPrimaryGroup(userId: string, groupId: string) {
  const db = getDb();
  // Muda na tela na hora e grava no banco; se falhar, a releitura desfaz.
  replaceDb({ ...db, session: { ...db.session, primaryGroupByUser: { ...db.session.primaryGroupByUser, [userId]: groupId } } });
  void supabase()
    .rpc("set_primary_group", { p_group: groupId })
    .then(({ error }) => (error ? refreshRemote() : undefined));
}
