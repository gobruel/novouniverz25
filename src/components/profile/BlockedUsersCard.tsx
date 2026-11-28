"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { SettingsSection } from "@/components/ui/SettingsCard";
import { listBlockedUsers } from "@/data/repository";
import { formatLongDate } from "@/lib/format";
import { socialService } from "@/services/social";

/** Configuração › Bloqueados (regras › Social da Fase 3): quem você bloqueou, com "Desbloquear". */
export function BlockedUsersCard() {
  const blocked = listBlockedUsers();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function unblock(id: string) {
    setBusy(id);
    setError(null);
    const r = await socialService.unblock(id);
    setBusy(null);
    if (!r.ok) setError("Não deu para desbloquear. Tente de novo em instantes.");
  }

  return (
    <SettingsSection
      title="Bloqueados"
      description="Quem você bloqueou não vê seu perfil completo nem manda pedidos. Desbloquear não refaz a amizade."
    >
      {blocked.length === 0 ? (
        <p className="text-body3 text-fg-muted">Você não bloqueou ninguém.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-white/10">
          {blocked.map(({ user, since }) => (
            <li key={user.id} className="flex items-center gap-4 py-3">
              <Avatar person={user} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-body3 font-extrabold">{user.displayName}</p>
                <p className="truncate text-label2 text-fg-muted">
                  @{user.handle} · desde {formatLongDate(since)}
                </p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                loading={busy === user.id}
                onClick={() => unblock(user.id)}
                aria-label={`Desbloquear ${user.displayName}`}
              >
                Desbloquear
              </Button>
            </li>
          ))}
        </ul>
      )}
      {error ? (
        <p role="alert" className="mt-3 text-label2 text-error-200">
          {error}
        </p>
      ) : null}
    </SettingsSection>
  );
}
