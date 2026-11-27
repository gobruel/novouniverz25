"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { FriendStatus } from "@/domain/social-rules";
import { socialService } from "@/services/social";

/** Adicionar amigo → Pedido enviado (cancelável); Aceitar pedido; Amigos. */
export function FriendButton({
  targetId,
  viewerId,
  friend,
  friendshipId,
  name,
  size = "md",
}: {
  targetId: string;
  viewerId: string;
  friend: FriendStatus;
  friendshipId?: string;
  name: string;
  size?: "sm" | "md";
}) {
  const [busy, setBusy] = useState(false);
  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    await action();
    setBusy(false);
  }
  if (friend === "friends") {
    return (
      <span className={`inline-flex items-center gap-2 rounded-full border-2 border-secondary-500 font-medium text-secondary-500 ${size === "sm" ? "h-8 px-4 text-[0.8125rem]" : "h-10 px-5 text-label1"}`}>
        <Check aria-hidden size={16} /> Amigos
      </span>
    );
  }
  if (friend === "outgoing" && friendshipId) {
    return (
      <div className="flex flex-col items-start gap-1">
        <Button size={size} variant="ghost" loading={busy} onClick={() => run(() => socialService.removeRequest(friendshipId, viewerId))}>
          Cancelar pedido
        </Button>
        <span role="status" className="text-label2 text-fg-muted">
          Pedido enviado. Falta {name} aceitar.
        </span>
      </div>
    );
  }
  if (friend === "incoming" && friendshipId) {
    return (
      <div className="flex flex-wrap gap-2">
        <Button size={size} loading={busy} onClick={() => run(() => socialService.accept(friendshipId, viewerId))}>
          Aceitar pedido
        </Button>
        <Button size={size} variant="ghost" disabled={busy} onClick={() => run(() => socialService.removeRequest(friendshipId, viewerId))}>
          Recusar
        </Button>
      </div>
    );
  }
  return (
    <Button size={size} loading={busy} onClick={() => run(() => socialService.sendRequest(viewerId, targetId))}>
      Adicionar amigo
    </Button>
  );
}

