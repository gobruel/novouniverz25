"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { inviteLink } from "@/components/dashboard/invite-link";
import { IconButton } from "@/components/ui/IconButton";
import { isGroupFull } from "@/domain/group-rules";
import type { Group } from "@/domain/types";

/** Atalho do convite ao lado do nome do grupo: copia o link (some com entradas fechadas ou grupo cheio). */
export function CopyInviteButton({ group }: { group: Group }) {
  const [state, setState] = useState<"idle" | "ok" | "error">("idle");
  if (!group.entriesOpen || isGroupFull(group)) return null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(inviteLink(group.inviteCode));
      setState("ok");
      setTimeout(() => setState("idle"), 2000);
    } catch {
      setState("error");
    }
  }

  const label = state === "ok" ? "Link de convite copiado" : state === "error" ? "Não deu para copiar. Use a aba Membros." : "Copiar link de convite";
  return (
    <span className="inline-flex items-center gap-2">
      <IconButton size="sm" label={label} title={label} icon={state === "ok" ? <Check size={16} /> : <Link2 size={16} />} onClick={copy} />
      <span role="status" className="text-label2 text-fg-muted">
        {state === "ok" ? "Link copiado" : state === "error" ? "Não deu para copiar" : null}
      </span>
    </span>
  );
}
