"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import type { BlockStatus, FriendStatus } from "@/domain/social-rules";
import { socialService } from "@/services/social";
import { PersonMenu } from "./PersonMenu";

/**
 * Adicionar amigo → Pedido enviado (cancelável); Aceitar pedido; Amigos (com o menu
 * Desfazer amizade, Bloquear e Denunciar). Com bloqueio: quem bloqueou vê
 * "Desbloquear"; quem foi bloqueado não vê botão de amizade.
 * `menu`: mostra "Mais opções" (Bloquear e Denunciar) também para quem não é amigo.
 */
export function FriendButton({
  targetId,
  friend,
  friendshipId,
  name,
  block = "none",
  menu = false,
  canRequest = true,
  size = "md",
}: {
  targetId: string;
  friend: FriendStatus;
  friendshipId?: string;
  name: string;
  block?: BlockStatus;
  menu?: boolean;
  /** A privacidade da pessoa deixa mandar um pedido novo (Fase 3: "só quem divide um grupo")? */
  canRequest?: boolean;
  size?: "sm" | "md";
}) {
  const [busy, setBusy] = useState(false);
  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    await action();
    setBusy(false);
  }
  const more = menu ? <PersonMenu targetId={targetId} name={name} isFriend={false} block={block} size={size} /> : null;

  if (block === "blocked") {
    return (
      <Row more={more}>
        <Button size={size} variant="ghost" loading={busy} onClick={() => run(() => socialService.unblock(targetId))}>
          Desbloquear
        </Button>
      </Row>
    );
  }
  if (block === "blocked-by") return more;
  if (friend === "friends") {
    return <PersonMenu targetId={targetId} name={name} isFriend block={block} size={size} />;
  }
  if (friend === "outgoing" && friendshipId) {
    return (
      <Row more={more}>
        <div className="flex flex-col items-start gap-1">
          <Button size={size} variant="ghost" loading={busy} onClick={() => run(() => socialService.removeRequest(friendshipId))}>
            Cancelar pedido
          </Button>
          <span role="status" className="text-label2 text-fg-muted">
            Pedido enviado. Falta {name} aceitar.
          </span>
        </div>
      </Row>
    );
  }
  if (friend === "incoming" && friendshipId) {
    return (
      <Row more={more}>
        <div className="flex flex-wrap gap-2">
          <Button size={size} loading={busy} onClick={() => run(() => socialService.accept(friendshipId))}>
            Aceitar pedido
          </Button>
          <Button size={size} variant="ghost" disabled={busy} onClick={() => run(() => socialService.removeRequest(friendshipId))}>
            Recusar
          </Button>
        </div>
      </Row>
    );
  }
  if (!canRequest) {
    return (
      <Row more={more}>
        <p className="max-w-56 text-label2 text-fg-muted">{name} só aceita pedidos de quem divide um grupo.</p>
      </Row>
    );
  }
  return (
    <Row more={more}>
      <Button size={size} loading={busy} onClick={() => run(() => socialService.sendRequest(targetId))}>
        Adicionar amigo
      </Button>
    </Row>
  );
}

function Row({ more, children }: { more: ReactNode; children: ReactNode }) {
  if (!more) return children;
  return (
    <div className="flex items-start gap-2">
      {children}
      {more}
    </div>
  );
}
