"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getDbVersion, getDb, subscribeDb } from "@/data/store";
import { startRemoteSync } from "@/data/remote-store";
import { useSyncPolling } from "@/data/use-sync-polling";

/** Telas que pedem login. O perfil visitado (/perfil/@x) e o convite (/convite/X, com Entrar e Criar conta) abrem para visitantes. */
function needsLogin(path: string) {
  return path === "/dashboard" || path === "/perfil" || path.startsWith("/grupo/");
}

/**
 * Começa a leitura do banco e acompanha a sessão. Quem abre uma tela interna
 * sem login vai para /entrar e volta depois.
 */
export function SessionGate() {
  const path = usePathname();
  const router = useRouter();
  useSyncPolling();

  useEffect(() => {
    startRemoteSync();
    const check = () => {
      // Só decide depois da primeira leitura (versão -1 = ainda carregando).
      if (getDbVersion() < 0) return;
      // Logado na landing: vai direto para o Dashboard (a landing é para quem não tem conta).
      if (getDb().session.userId) {
        if (path === "/") router.replace("/dashboard");
        return;
      }
      if (!needsLogin(path)) return;
      const back = window.location.pathname + window.location.search;
      router.replace(`/entrar?voltar=${encodeURIComponent(back)}`);
    };
    check();
    return subscribeDb(check);
  }, [path, router]);

  return null;
}
