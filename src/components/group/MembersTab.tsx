"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { inviteLink } from "@/components/dashboard/invite-link";
import { Alert } from "@/components/ui/Alert";
import { AVATAR_HOVER, Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SyncStatus } from "@/components/ui/SyncStatus";
import { Tag } from "@/components/ui/Tag";
import { ConfirmDialog } from "@/components/ui/Modal";
import { groupWeeks, memberWeekPlays } from "@/data/group-chart";
import { getUser } from "@/data/repository";
import { profileHref } from "@/data/social";
import { LIMITS } from "@/domain/constants";
import { activeMembers, isAdmin, isGroupFull } from "@/domain/group-rules";
import type { Group, Membership, Week } from "@/domain/types";
import { formatDayShort, formatLongDate, formatNumber, formatWeekRange } from "@/lib/format";
import { groupService } from "@/services/groups";

/** Aba Membros (grupo - avatares.jpeg + mapa-de-telas › Membros). */
export function MembersTab({ group, userId }: { group: Group; userId: string }) {
  const members = activeMembers(group);
  const weeks = groupWeeks(group);
  const latest = weeks[weeks.length - 1] ?? null;
  const viewerIsAdmin = isAdmin(group, userId);
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function confirmRemove() {
    if (!removing) return;
    setBusy(true);
    const result = await groupService.removeMember(group.id, removing.id, userId);
    setBusy(false);
    setFeedback(result.ok ? `${removing.name} saiu do grupo.` : "Ops. Não deu para remover. Tente de novo.");
    setRemoving(null);
  }

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-h3">
          {members.length} {members.length === 1 ? "membro" : "membros"}
          <span className="ml-2 font-mono text-body3 font-normal text-fg-muted">de {LIMITS.maxMembersPerGroup}</span>
        </h2>
        {latest ? (
          <p className="font-mono text-label2 text-fg-muted">
            Plays da semana #{weeks.length} · {formatWeekRange(latest.start, latest.end)}
          </p>
        ) : null}
      </div>

      {feedback ? <Alert tone="success">{feedback}</Alert> : null}

      <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((m) => (
          <MemberCard
            key={m.userId}
            membership={m}
            isYou={m.userId === userId}
            latest={latest}
            onRemove={
              viewerIsAdmin && m.userId !== userId
                ? () => {
                    setFeedback(null);
                    setRemoving({ id: m.userId, name: getUser(m.userId)?.displayName ?? "O membro" });
                  }
                : undefined
            }
          />
        ))}
      </ul>

      <ConfirmDialog
        open={removing !== null}
        title={removing ? `Remover ${removing.name} do grupo?` : undefined}
        description="Funciona como uma saída: as semanas fechadas ficam como estão e a pessoa deixa de aparecer nas próximas. Ela pode voltar com um convite."
        confirmLabel="Remover"
        cancelLabel="Cancelar"
        loading={busy}
        onConfirm={confirmRemove}
        onCancel={() => setRemoving(null)}
      />

      <InviteCard group={group} />
    </div>
  );
}

function MemberCard({
  membership,
  isYou,
  latest,
  onRemove,
}: {
  membership: Membership;
  isYou: boolean;
  latest: Week | null;
  /** Só para o administrador, nos outros membros. */
  onRemove?: () => void;
}) {
  const user = getUser(membership.userId);
  if (!user) return null;
  const countsFrom = membership.countsFromWeekId?.replace(/^w-/, "");
  const countsLater = Boolean(countsFrom && latest && countsFrom > latest.start.slice(0, 10));
  const plays = latest && !countsLater ? memberWeekPlays(user.id, latest.id) : null;

  let playsText: string;
  if (!latest) playsText = "Nenhuma semana fechada ainda";
  else if (countsLater) playsText = "Ainda não conta nesta semana";
  else if (plays === null) playsText = "Sem dados nesta semana";
  else playsText = `${formatNumber(plays)} plays`;

  return (
    <li className="flex gap-4">
      {user.removed ? (
        <Avatar person={user} size="lg" className="size-20 shrink-0 text-xl ring-0" />
      ) : (
        <Link href={isYou ? "/perfil" : profileHref(user)} tabIndex={-1} aria-hidden className="group flex shrink-0 self-start rounded-full">
          <Avatar person={user} size="lg" className={cn("size-20 text-xl ring-0", AVATAR_HOVER)} />
        </Link>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {user.removed ? (
            <p className="truncate text-body1 font-extrabold">Usuário removido</p>
          ) : (
            <Link
              href={isYou ? "/perfil" : profileHref(user)}
              title={`Ver o perfil de ${user.displayName}`}
              className="truncate text-body1 font-extrabold underline-offset-4 hover:text-secondary-500 hover:underline"
            >
              {user.displayName}
            </Link>
          )}
          {membership.role === "admin" ? <Tag tone="secondary" className="px-2 py-0.5">Admin</Tag> : null}
          {isYou ? <Tag tone="neutral" className="px-2 py-0.5">Você</Tag> : null}
        </div>
        {user.handle ? <p title={`@${user.handle}`} className="truncate text-body3 text-fg/90">@{user.handle}</p> : null}
        <p className="mt-1 font-mono text-[11px] text-fg-muted">
          Membro desde:
          <br />
          {formatLongDate(membership.joinedAt)}
        </p>
        {countsFrom ? (
          <p className="mt-2 text-label2 text-primary-200">
            Entrou depois do início: {countsLater ? "passa a contar" : "conta"} a partir de {formatDayShort(countsFrom)}
          </p>
        ) : null}
        <p className="mt-2 text-label2 font-semibold">{playsText}</p>
        <SyncStatus connection={user.lastfm} className="mt-1" />
        {isYou && user.lastfm.status === "error" ? (
          <Link href="/perfil?aba=configuracao" className="mt-1 inline-block text-label2 font-semibold text-secondary-500 underline-offset-2 hover:underline">
            Ressincronizar na Configuração
          </Link>
        ) : null}
        {onRemove ? (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remover ${user.displayName} do grupo`}
            className="mt-2 rounded-full text-label2 font-semibold text-error-200 underline-offset-2 hover:underline"
          >
            Remover do grupo
          </button>
        ) : null}
      </div>
    </li>
  );
}

function InviteCard({ group }: { group: Group }) {
  const [copied, setCopied] = useState<"ok" | "error" | null>(null);
  const link = inviteLink(group.inviteCode);
  const full = isGroupFull(group);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied("ok");
    } catch {
      setCopied("error");
    }
  }

  return (
    <Card className="p-6 sm:p-8">
      <h2 className="text-h4">Convidar</h2>
      {!group.entriesOpen ? (
        <Alert tone="warning" className="mt-4">
          As entradas estão fechadas. O administrador pode reabrir em Configuração.
        </Alert>
      ) : full ? (
        <Alert tone="warning" className="mt-4">
          O grupo chegou ao limite de {LIMITS.maxMembersPerGroup} membros.
        </Alert>
      ) : (
        <>
          <p className="mt-2 text-body3 text-fg/90">
            {group.status === "started"
              ? "Quem entrar agora fica de fora do passado e passa a contar a partir da próxima semana inteira."
              : "Cada entrada recalcula o chart de rascunho até o grupo ser iniciado."}
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-[auto_1fr_auto] sm:items-end">
            <div>
              <p className="text-label2 text-fg-muted">Código</p>
              <p className="mt-1 font-mono text-h4 font-bold tracking-wider">{group.inviteCode}</p>
            </div>
            <div className="min-w-0">
              <p className="text-label2 text-fg-muted">Link</p>
              <p className="mt-1 truncate rounded-lg bg-field px-3 py-2 font-mono text-label1">{link}</p>
            </div>
            <Button variant="outline" onClick={copy} icon={copied === "ok" ? <Check size={18} /> : <Copy size={18} />}>
              Copiar link
            </Button>
          </div>
          {copied === "ok" ? (
            <Alert tone="success" className="mt-4">
              Link copiado! Compartilhe sem cautela.
            </Alert>
          ) : copied === "error" ? (
            <Alert tone="error" className="mt-4">
              Não deu para copiar. Selecione o link e copie manualmente.
            </Alert>
          ) : null}
        </>
      )}
    </Card>
  );
}
