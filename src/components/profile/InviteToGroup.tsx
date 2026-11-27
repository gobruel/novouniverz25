"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { inviteLink } from "@/components/dashboard/invite-link";
import { Button } from "@/components/ui/Button";
import { Popover } from "@/components/ui/Popover";
import { isActiveMember, isGroupFull } from "@/domain/group-rules";
import type { Group } from "@/domain/types";

/**
 * "Convidar para um grupo" no perfil visitado: copia o link de convite de um
 * dos seus grupos. Qualquer membro copia enquanto as entradas estão abertas;
 * o administrador libera pelo interruptor de entradas (decidido em 27/11/2026).
 * O convite por notificação interna fica para a Fase 3.
 */
export function InviteToGroup({ groups, targetId, name }: { groups: Group[]; targetId: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const options = groups.filter((g) => !isActiveMember(g, targetId));

  async function copy(group: Group) {
    try {
      await navigator.clipboard.writeText(inviteLink(group.inviteCode));
      setCopied(group.id);
    } catch {
      setCopied(null);
    }
  }

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setCopied(null);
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
      {options.length === 0 ? (
        <p className="text-label2 text-fg-muted">{name} já está em todos os seus grupos.</p>
      ) : (
        <>
          <p className="text-left text-label2 text-fg-muted">Copie o link e envie para {name}.</p>
          <ul className="mt-3 flex flex-col gap-1 text-left">
            {options.map((g) => {
              const blocked = !g.entriesOpen ? "Entradas fechadas" : isGroupFull(g) ? "Grupo lotado" : null;
              return (
                <li key={g.id}>
                  <button
                    type="button"
                    disabled={Boolean(blocked)}
                    onClick={() => copy(g)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="min-w-0">
                      <span title={g.name} className="block truncate text-label1 font-bold">
                        {g.name}
                      </span>
                      {blocked ? <span className="block text-[11px] text-fg-muted">{blocked}</span> : null}
                    </span>
                    {copied === g.id ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-label2 text-secondary-500">
                        <Check aria-hidden size={14} /> Copiado
                      </span>
                    ) : !blocked ? (
                      <Copy aria-hidden size={14} className="shrink-0 text-fg-muted" />
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Popover>
  );
}
