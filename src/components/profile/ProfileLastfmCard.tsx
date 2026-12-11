"use client";

import { useState } from "react";
import { Radio } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Modal";
import { SyncStatus } from "@/components/ui/SyncStatus";
import type { User } from "@/domain/types";
import { profileService } from "@/services/profile";
import { authService } from "@/services/auth";
import { SettingsField, SettingsSection } from "@/components/ui/SettingsCard";
import type { Feedback } from "@/components/ui/settings-feedback";

/** Last.fm: conectar por autorização, desconectar, reconectar e "Tentar novamente". */
export function LastfmCard({ user, onFeedback }: { user: User; onFeedback: (f: Feedback) => void }) {
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const lastfm = user.lastfm;

  async function connect() {
    setBusy(true);
    const result = await authService.connectLastfm();
    setBusy(false);
    onFeedback(
      result.ok
        ? { tone: "success", text: "Last.fm conectado. Seu histórico entrou na fila de sincronização." }
        : { tone: "error", text: "Ops. Não conseguimos falar com o Last.fm. Tente novamente." },
    );
  }

  async function disconnect() {
    setBusy(true);
    await profileService.disconnectLastfm();
    setBusy(false);
    setConfirmOpen(false);
    onFeedback({ tone: "success", text: "Last.fm desconectado. A sincronização parou." });
  }

  async function retry() {
    setBusy(true);
    const r = await profileService.retrySync();
    setBusy(false);
    if (!r.ok) onFeedback({ tone: "error", text: r.message });
  }

  return (
    <SettingsSection title="Last.fm" description="A conexão é feita por autorização no próprio Last.fm.">
      {lastfm.status === "disconnected" ? (
        <div className="flex flex-col items-start gap-4">
          <p className="flex items-start gap-2 text-body3 text-fg/90">
            <Radio aria-hidden size={18} className="mt-0.5 shrink-0 text-primary-200" />
            Sem a conexão, seus plays não entram no seu chart nem nos charts dos seus grupos.
          </p>
          <Button onClick={connect} loading={busy}>
            Conectar Last.fm
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <SettingsField label="Conta" value={lastfm.username} />
          <SyncStatus connection={lastfm} onRetry={retry} retryDisabled={busy} />
          <div className="flex flex-wrap justify-end gap-3">
            {lastfm.status === "error" && lastfm.failure === "permanent" ? (
              <Button size="sm" onClick={connect} loading={busy}>
                Reconectar
              </Button>
            ) : null}
            <Button variant="outline" size="sm" onClick={() => setConfirmOpen(true)} disabled={busy}>
              Desconectar
            </Button>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={confirmOpen}
        description="A sincronização para. As semanas que já fecharam continuam como estão, e você pode conectar de novo depois."
        confirmLabel="Desconectar"
        cancelLabel="Cancelar"
        loading={busy}
        onConfirm={disconnect}
        onCancel={() => setConfirmOpen(false)}
      />
    </SettingsSection>
  );
}
