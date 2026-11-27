"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getDbVersion, getDb, subscribeDb } from "@/data/mock-store";
import { startRemoteSync } from "@/data/remote-store";
import { isSupabaseMode } from "@/lib/supabase";

/** Telas que pedem login. O perfil visitado (/perfil/@x) abre para visitantes. */
function needsLogin(path: string) {
  return path === "/dashboard" || path === "/perfil" || path.startsWith("/grupo/") || path.startsWith("/convite/");
}

/**
 * Modo Supabase: começa a leitura do banco e acompanha a sessão. Quem abre uma
 * tela interna sem login vai para /entrar e volta depois. No modo simulado, nada.
 */
export function SessionGate() {
  const path = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!isSupabaseMode) return;
    startRemoteSync();
    const check = () => {
      // Só decide depois da primeira leitura (versão -1 = ainda carregando).
      if (getDbVersion() < 0 || getDb().session.userId || !needsLogin(path)) return;
      const back = window.location.pathname + window.location.search;
      router.replace(`/entrar?voltar=${encodeURIComponent(back)}`);
    };
    check();
    return subscribeDb(check);
  }, [path, router]);

  return null;
}
