"use client";

import { useState } from "react";
import { Check, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Popover } from "@/components/ui/Popover";
import { INVITE_ERROR_TEXT } from "@/data/privacy-texts";
import { isActiveMember, isGroupFull } from "@/domain/group-rules";
import { canInviteToGroup } from "@/domain/privacy-rules";
import type { Group, User } from "@/domain/types";
import { invitationService } from "@/services/invitations";

/**
 * "Convidar para um grupo" no perfil visitado: manda o convite pela plataforma
 * (Fase 3, fatia 3); a pessoa aceita pela notificação. Qualquer membro convida
 * enquanto as entradas estão abertas; respeita "Quem pode convidar" de quem recebe.
 */
export function InviteToGroup({ groups, target, isFriend }: { groups: Group[]; target: User; isFriend: boolean }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [sent, setSent] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const name = target.displayName;
  const options = groups.filter((g) => !isActiveMember(g, target.id));
  const allowed = canInviteToGroup(target.privacy, isFriend);

  async function invite(group: Group) {
    setBusy(group.id);
    setError(null);
    const r = await invitationService.invite(group.id, target.handle);
    setBusy(null);
    if (r.ok) setSent((s) => ({ ...s, [group.id]: "Convite enviado" }));
    else if (r.error === "already-invited") setSent((s) => ({ ...s, [group.id]: "Já convidado" }));
    else setError(INVITE_ERROR_TEXT[r.error]);
  }

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setError(null);
      }}
      label={`Convidar ${name} para um grupo`}
      align="start"
      width="w-[min(18rem,calc(100vw-2rem))]"
      trigger={(props) => (
        <Button variant="ghost" size="sm" className="mt-4" {...props}>
          Convidar para um grupo
        </Button>
      )}
    >
      {!allowed ? (
        <p className="text-left text-label2 text-fg-muted">{name} só recebe convites de amigos.</p>
      ) : options.length === 0 ? (
        <p className="text-label2 text-fg-muted">{name} já está em todos os seus grupos.</p>
      ) : (
        <>
          <p className="text-left text-label2 text-fg-muted">{name} recebe o convite nas notificações.</p>
          <ul className="mt-3 flex flex-col gap-1 text-left">
            {options.map((g) => {
              const blocked = !g.entriesOpen ? "Entradas fechadas" : isGroupFull(g) ? "Grupo lotado" : null;
              const done = sent[g.id];
              return (
                <li key={g.id}>
                  <button
                    type="button"
                    disabled={Boolean(blocked) || Boolean(done) || busy !== null}
                    onClick={() => invite(g)}
                    aria-busy={busy === g.id || undefined}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left hover:bg-white/5 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                  >
                    <span className={blocked ? "min-w-0 opacity-50" : "min-w-0"}>
                      <span title={g.name} className="block truncate text-label1 font-bold">
                        {g.name}
                      </span>
                      {blocked ? <span className="block text-[11px] text-fg-muted">{blocked}</span> : null}
                    </span>
                    {done ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-label2 text-secondary-500">
                        <Check aria-hidden size={14} /> {done}
                      </span>
                    ) : !blocked ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-label2 text-fg-muted">
                        <Send aria-hidden size={14} /> {busy === g.id ? "Enviando…" : "Convidar"}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
          {error ? (
            <p role="alert" className="mt-2 text-left text-label2 text-error-200">
              {error}
            </p>
          ) : null}
        </>
      )}
    </Popover>
  );
}
