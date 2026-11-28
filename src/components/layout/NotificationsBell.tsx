"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BarChart3, Bell, BellOff } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { Popover } from "@/components/ui/Popover";
import { Skeleton } from "@/components/ui/Spinner";
import { fetchNotifications, notificationText, useNotifications } from "@/data/notifications";
import { notificationHref, timeAgo, unreadCount, type AppNotification } from "@/domain/notification-rules";
import { cn } from "@/lib/cn";
import { useNow } from "@/lib/use-now";
import { INVITATION_BLOCK_TEXT } from "@/data/privacy-texts";
import { invitationService } from "@/services/invitations";
import { notificationsService } from "@/services/notifications";
import { startPageLoading } from "./PageLoadingBar";

/**
 * Sino do cabeçalho (cabeçalho.jpeg: ponto vermelho de novidade). O Figma não
 * desenha o painel; ele segue o menu da conta. Abrir marca tudo como lido, mas
 * o que era novo continua destacado até fechar.
 */
export function NotificationsBell() {
  const state = useNotifications();
  const now = useNow(60_000);
  const [open, setOpen] = useState(false);
  // Ids que estavam sem ler quando o painel abriu (continuam destacados).
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const list = state.status === "ready" ? state.list : [];
  const unread = unreadCount(list);

  function toggle(next: boolean) {
    setOpen(next);
    if (next && unread > 0) {
      setFresh(new Set(list.filter((n) => !n.readAt).map((n) => n.id)));
      void notificationsService.markAllRead();
    }
    if (!next) setFresh(new Set());
  }

  return (
    <Popover
      open={open}
      onOpenChange={toggle}
      label="Notificações"
      width="sm:w-96"
      // No celular, ocupa a largura do cabeçalho (o sino fica perto do meio e o painel sairia da tela).
      mobileFullWidth
      className="p-0! max-sm:mx-4"
      trigger={(props) => (
        <IconButton
          {...props}
          label={unread > 0 ? `Notificações (${unread} ${unread === 1 ? "nova" : "novas"})` : "Notificações"}
          icon={<Bell size={18} />}
          dot={unread > 0}
        />
      )}
    >
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <h2 className="text-body3 font-extrabold">Notificações</h2>
      </div>
      <div className="max-h-[min(28rem,70vh)] overflow-y-auto">
        {state.status === "loading" ? (
          <ul aria-busy="true" aria-label="Carregando notificações" className="flex flex-col gap-4 p-5">
            {[0, 1, 2].map((i) => (
              <li key={i} className="flex items-center gap-3">
                <Skeleton className="size-11 shrink-0 rounded-full" />
                <Skeleton className="h-9 flex-1" />
              </li>
            ))}
          </ul>
        ) : state.status === "error" ? (
          <div role="alert" className="flex flex-col items-start gap-3 p-5 text-label1 text-fg-muted">
            Não deu para carregar as notificações.
            <Button size="sm" variant="ghost" onClick={() => void fetchNotifications()}>
              Tentar de novo
            </Button>
          </div>
        ) : list.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-10 text-center text-label1 text-fg-muted">
            <BellOff aria-hidden size={28} />
            Nada por aqui ainda. Pedidos de amizade, convites para grupo e charts fechados aparecem aqui.
          </div>
        ) : (
          <ul className="flex flex-col py-2">
            {list.map((n) => (
              <NotificationRow key={n.id} n={n} isNew={fresh.has(n.id) || !n.readAt} now={now} onNavigate={() => setOpen(false)} />
            ))}
          </ul>
        )}
      </div>
    </Popover>
  );
}

function NotificationRow({ n, isNew, now, onNavigate }: { n: AppNotification; isNew: boolean; now: Date | null; onNavigate: () => void }) {
  const href = notificationHref(n);
  const { lead, rest } = notificationText(n);
  const body = (
    <>
      {n.kind === "chart-closed" || !n.actor ? (
        <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-500/20 text-primary-200">
          <BarChart3 size={20} />
        </span>
      ) : (
        <Avatar person={n.actor} size="md" />
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-label1 leading-snug">
          <strong className="font-extrabold">{lead}</strong>
          {rest}
        </span>
        <span className="mt-0.5 block font-mono text-[11px] text-fg-muted">
          {now ? timeAgo(n.createdAt, now) : ""}
          {isNew ? <span className="sr-only"> (nova)</span> : null}
        </span>
      </span>
      {isNew ? <span aria-hidden className="size-2 shrink-0 rounded-full bg-secondary-500" /> : null}
    </>
  );
  const row = cn("flex items-center gap-3 px-5 py-3", isNew && "bg-primary-500/10");
  if (n.kind === "group-invite") {
    return (
      <li className={cn(row, "flex-wrap")}>
        {body}
        <InvitationActions n={n} onNavigate={onNavigate} />
      </li>
    );
  }
  return (
    <li>
      {href ? (
        <Link
          href={href}
          onClick={() => {
            onNavigate();
            startPageLoading();
          }}
          className={cn(row, "hover:bg-white/5")}
        >
          {body}
        </Link>
      ) : (
        <div className={row}>{body}</div>
      )}
    </li>
  );
}

/** Convite para grupo: Aceitar (entra e abre o grupo) ou Recusar, no próprio aviso. */
function InvitationActions({ n, onNavigate }: { n: AppNotification; onNavigate: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"accept" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inv = n.invitation;
  if (!inv) return null;

  async function accept(id: string) {
    setBusy("accept");
    setError(null);
    const r = await invitationService.accept(id);
    setBusy(null);
    if (r.ok) {
      onNavigate();
      startPageLoading();
      router.push(`/grupo/${r.slug}`);
    } else {
      setError(r.error === "invalid" || r.error === "network" ? "Ops. Não deu para entrar. Tente de novo." : INVITATION_BLOCK_TEXT[r.error]);
    }
  }

  async function decline(id: string) {
    setBusy("decline");
    setError(null);
    const r = await invitationService.decline(id);
    setBusy(null);
    if (!r.ok) setError("Ops. Não deu para recusar. Tente de novo.");
  }

  return (
    <div className="basis-full pl-14">
      {inv.block ? (
        <p className="text-label2 text-fg-muted">{INVITATION_BLOCK_TEXT[inv.block]}</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" loading={busy === "accept"} disabled={busy !== null} onClick={() => accept(inv.id)}>
            Aceitar
          </Button>
          <Button size="sm" variant="ghost" loading={busy === "decline"} disabled={busy !== null} onClick={() => decline(inv.id)}>
            Recusar
          </Button>
        </div>
      )}
      {error ? (
        <p role="alert" className="mt-2 text-label2 text-error-200">
          {error}
        </p>
      ) : null}
    </div>
  );
}
