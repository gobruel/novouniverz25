"use client";

import Link from "next/link";
import { useState } from "react";
import { Radio } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { SyncStatus } from "@/components/ui/SyncStatus";
import type { User } from "@/domain/types";
import { LastfmReturnNotice, useLastfmReturn } from "@/components/ui/LastfmReturnNotice";
import { useSyncPolling } from "@/data/use-sync-polling";
import { profileService } from "@/services/profile";
import { connectLastfm } from "@/services/session";

/**
 * Conexão com o Last.fm no Dashboard. Sem conexão: convite para conectar
 * (autorização no Last.fm; simulada no modo simulado). Com conexão: só a última sincronização.
 */
export function LastfmCard({ user }: { user: User }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const lastfmReturn = useLastfmReturn();
  const [retryError, setRetryError] = useState<string | null>(null);
  useSyncPolling(user.lastfm);

  if (user.lastfm.status !== "disconnected") {
    // Falha na sincronização: avisa e oferece ressincronizar (decidido em 27/11/2026).
    return (
      <div className="flex flex-col gap-3">
        <LastfmReturnNotice result={lastfmReturn} />
        {retryError ? <Alert tone="warning">{retryError}</Alert> : null}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <SyncStatus
            connection={user.lastfm}
            onRetry={async () => {
              const r = await profileService.retrySync(user.id);
              setRetryError(r.ok ? null : r.message);
            }}
          />
          {user.lastfm.status === "error" && user.lastfm.failure === "permanent" ? (
            <Link href="/perfil?aba=configuracao" className="text-label2 font-semibold text-secondary-500 underline-offset-2 hover:underline">
              Reconectar o Last.fm
            </Link>
          ) : null}
        </div>
      </div>
    );
  }

  async function connect() {
    setLoading(true);
    setError(false);
    const result = await connectLastfm(user.id);
    setLoading(false);
    if (!result.ok) setError(true);
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-primary-500/70 bg-primary-950/60 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <Radio aria-hidden size={22} className="mt-0.5 shrink-0 text-primary-200" />
        <div>
          <p className="text-body3 font-bold">Conecte seu Last.fm</p>
          <p className="mt-1 text-label1 text-fg-muted">
            Sem a conexão, seus plays não entram nos charts dos seus grupos. A autorização é feita no próprio Last.fm.
          </p>
          <LastfmReturnNotice result={error ? null : lastfmReturn} className="mt-3" />
          {error ? (
            <Alert tone="error" className="mt-3">
              Ops. Não conseguimos falar com o Last.fm. Tente novamente.
            </Alert>
          ) : null}
        </div>
      </div>
      <Button onClick={connect} loading={loading} className="self-start sm:self-auto">
        Conectar Last.fm
      </Button>
    </div>
  );
}
