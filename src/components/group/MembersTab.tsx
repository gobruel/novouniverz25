"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Check, Copy, RefreshCw, Send } from "lucide-react";
import { TextField } from "@/components/ui/TextField";
import { INVITE_ERROR_TEXT } from "@/data/privacy-texts";

import { invitationService } from "@/services/invitations";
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
import { GROUP_INVITATIONS, LIMITS } from "@/domain/constants";
import { activeMembers, isAdmin, isGroupFull } from "@/domain/group-rules";
import type { Group, Membership, Week } from "@/domain/types";
import { formatDayShort, formatLongDate, formatNumber, formatWeekRange } from "@/lib/format";
import { groupService } from "@/services/groups";

/** Plays de um membro na última semana fechada (null = não conta ou sem dados). */
function memberPlays(m: Membership, latest: Week | null) {
  const countsFrom = m.countsFromWeekId?.replace(/^w-/, "");
  const countsLater = Boolean(countsFrom && latest && countsFrom > latest.start.slice(0, 10));
  return { countsFrom, countsLater, plays: latest && !countsLater ? memberWeekPlays(m.userId, latest.id) : null };
}

/**
 * Aba Membros (grupo - avatares.jpeg + mapa-de-telas › Membros), reorganizada em 02/12/2026:
 * administração no topo, depois os membros por plays da semana (quem mais ouviu primeiro),
 * e o convite numa coluna ao lado (embaixo no celular).
 */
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

  const admins = members.filter((m) => m.role === "admin");
  // Membros por plays da semana (sem dados por último); empate pelo nome.
  const others = members
    .filter((m) => m.role !== "admin")
    .map((m) => ({ m, plays: memberPlays(m, latest).plays }))
    .sort((x, y) => (y.plays ?? -1) - (x.plays ?? -1) || (getUser(x.m.userId)?.displayName ?? "").localeCompare(getUser(y.m.userId)?.displayName ?? ""))
    .map((x) => x.m);
  const topPlays = Math.max(0, ...members.map((m) => memberPlays(m, latest).plays ?? 0));
  const fill = Math.min(100, Math.round((members.length / LIMITS.maxMembersPerGroup) * 100));

  const row = (m: Membership, rank?: number) => (
    <MemberRow
      key={m.userId}
      membership={m}
      rank={rank}
      isYou={m.userId === userId}
      latest={latest}
      topPlays={topPlays}
      onRemove={
        viewerIsAdmin && m.userId !== userId
          ? () => {
              setFeedback(null);
              setRemoving({ id: m.userId, name: getUser(m.userId)?.displayName ?? "O membro" });
            }
          : undefined
      }
    />
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <div className="flex min-w-0 flex-col gap-8">
        <div className="flex flex-col gap-3">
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
          <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-secondary-500" style={{ width: `${fill}%` }} />
          </div>
        </div>

        {feedback ? <Alert tone="success">{feedback}</Alert> : null}

        <section aria-labelledby="membros-admin">
          <h3 id="membros-admin" className="mb-3 font-mono text-label2 uppercase tracking-wider text-fg-muted">
            {admins.length === 1 ? "Administração" : `Administração · ${admins.length}`}
          </h3>
          <ul className="flex flex-col gap-2">{admins.map((m) => row(m))}</ul>
        </section>

        {others.length ? (
          <section aria-labelledby="membros-lista">
            <h3 id="membros-lista" className="mb-3 font-mono text-label2 uppercase tracking-wider text-fg-muted">
              Membros · por plays da semana
            </h3>
            <ul className="flex flex-col gap-2">{others.map((m, i) => row(m, i + 1))}</ul>
          </section>
        ) : (
          <p className="text-body3 text-fg-muted">Ainda não há outros membros. Mande o convite ao lado.</p>
        )}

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
      </div>

      <aside className="lg:sticky lg:top-6">
        <InviteCard group={group} viewerIsAdmin={viewerIsAdmin} />
      </aside>
    </div>
  );
}

function MemberRow({
  membership,
  rank,
  isYou,
  latest,
  topPlays,
  onRemove,
}: {
  membership: Membership;
  /** Posição por plays (só na lista de membros). */
  rank?: number;
  isYou: boolean;
  latest: Week | null;
  topPlays: number;
  /** Só para o administrador, nos outros membros. */
  onRemove?: () => void;
}) {
  const user = getUser(membership.userId);
  if (!user) return null;
  const { countsFrom, countsLater, plays } = memberPlays(membership, latest);
  const admin = membership.role === "admin";

  let playsNote: string | null = null;
  if (!latest) playsNote = "Nenhuma semana fechada";
  else if (countsLater) playsNote = "Ainda não conta";
  else if (plays === null) playsNote = "Sem dados";
  const bar = plays && topPlays ? Math.max(4, Math.round((plays / topPlays) * 100)) : 0;

  return (
    <li
      className={cn(
        "flex items-center gap-4 rounded-card border px-4 py-3 sm:px-5",
        admin ? "border-secondary-500/40 bg-secondary-500/5" : "border-white/5 bg-surface",
        isYou && !admin ? "border-white/20" : "",
      )}
    >
      {rank ? <span className="hidden w-6 shrink-0 text-right font-mono text-label2 text-fg-muted sm:block">{rank}</span> : null}
      {user.removed ? (
        <Avatar person={user} size="lg" className="size-14 shrink-0 text-lg ring-0" />
      ) : (
        <Link href={isYou ? "/perfil" : profileHref(user)} tabIndex={-1} aria-hidden className="group flex shrink-0 rounded-full">
          <Avatar person={user} size="lg" className={cn("size-14 text-lg ring-0", admin ? "ring-2 ring-secondary-500" : "", AVATAR_HOVER)} />
        </Link>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {user.removed ? (
            <p className="truncate text-body2 font-extrabold">Usuário removido</p>
          ) : (
            <Link
              href={isYou ? "/perfil" : profileHref(user)}
              title={`Ver o perfil de ${user.displayName}`}
              className="truncate text-body2 font-extrabold underline-offset-4 hover:text-secondary-500 hover:underline"
            >
              {user.displayName}
            </Link>
          )}
          {admin ? <Tag tone="secondary" className="px-2 py-0.5">Admin</Tag> : null}
          {isYou ? <Tag tone="neutral" className="px-2 py-0.5">Você</Tag> : null}
        </div>
        <p className="truncate text-label2 text-fg-muted">
          {user.handle ? `@${user.handle} · ` : ""}desde {formatLongDate(membership.joinedAt)}
        </p>
        {countsFrom ? (
          <p className="mt-0.5 text-xs text-primary-200">
            {countsLater ? "Passa a contar" : "Conta"} a partir de {formatDayShort(countsFrom)}
          </p>
        ) : null}
        <SyncStatus connection={user.lastfm} className="mt-1" />
        {isYou && user.lastfm.status === "error" ? (
          <Link href="/perfil?aba=configuracao" className="mt-1 inline-block text-label2 font-semibold text-secondary-500 underline-offset-2 hover:underline">
            Ressincronizar na Configuração
          </Link>
        ) : null}
      </div>
      <div className="flex w-24 shrink-0 flex-col items-end gap-1 sm:w-32">
        {playsNote ? (
          <span className="text-right text-xs text-fg-muted">{playsNote}</span>
        ) : (
          <>
            <span className="font-mono text-body2 font-bold">{formatNumber(plays ?? 0)}</span>
            <span className="text-xs text-fg-muted">plays</span>
            <span aria-hidden className="h-1 w-full overflow-hidden rounded-full bg-white/10">
              <span className="block h-full rounded-full bg-primary-200" style={{ width: `${bar}%` }} />
            </span>
          </>
        )}
        {onRemove ? (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remover ${user.displayName} do grupo`}
            className="mt-1 rounded-full text-xs font-semibold text-error-200 underline-offset-2 hover:underline"
          >
            Remover
          </button>
        ) : null}
      </div>
    </li>
  );
}

function InviteCard({ group, viewerIsAdmin }: { group: Group; viewerIsAdmin: boolean }) {
  const [copied, setCopied] = useState<"ok" | "error" | null>(null);
  const [confirmNew, setConfirmNew] = useState(false);
  const [renewing, setRenewing] = useState(false);
  const [renewed, setRenewed] = useState<"ok" | "error" | null>(null);

  async function renew() {
    setRenewing(true);
    const r = await groupService.regenerateInviteCode(group.id);
    setRenewing(false);
    setConfirmNew(false);
    setCopied(null);
    setRenewed(r.ok ? "ok" : "error");
  }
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
    <Card className="p-6">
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
          <div className="mt-5 flex flex-col gap-4">
            <div>
              <p className="text-label2 text-fg-muted">Código</p>
              <p className="mt-1 font-mono text-h4 font-bold tracking-wider">{group.inviteCode}</p>
            </div>
            <div className="min-w-0">
              <p className="text-label2 text-fg-muted">Link</p>
              <p className="mt-1 truncate rounded-lg bg-field px-3 py-2 font-mono text-label1">{link}</p>
            </div>
            <Button variant="outline" className="w-full" onClick={copy} icon={copied === "ok" ? <Check size={18} /> : <Copy size={18} />}>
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
          {viewerIsAdmin ? (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button variant="ghost" size="sm" icon={<RefreshCw size={14} />} onClick={() => setConfirmNew(true)}>
                Gerar novo código
              </Button>
              {renewed === "ok" ? (
                <span role="status" className="text-label2 text-secondary-500">
                  Código novo pronto. O antigo e o link anterior não funcionam mais.
                </span>
              ) : renewed === "error" ? (
                <span role="alert" className="text-label2 text-error-200">
                  Não deu para gerar outro código. Tente de novo.
                </span>
              ) : null}
            </div>
          ) : null}
          <ConfirmDialog
            open={confirmNew}
            title="Gerar um código novo?"
            description="O código e o link atuais param de funcionar na hora. Quem já está no grupo não é afetado."
            confirmLabel="Gerar novo código"
            cancelLabel="Cancelar"
            loading={renewing}
            onConfirm={renew}
            onCancel={() => setConfirmNew(false)}
          />
          <InviteByHandle groupId={group.id} />
        </>
      )}
    </Card>
  );
}

/** Convite pela plataforma (regras › Social da Fase 3): pelo @ completo; a pessoa aceita pela notificação. */
function InviteByHandle({ groupId }: { groupId: string }) {
  const [handle, setHandle] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!handle.trim().replace(/^@+/, "")) {
      setResult({ tone: "error", text: "Digite o @ de quem você quer convidar." });
      return;
    }
    setBusy(true);
    setResult(null);
    const r = await invitationService.invite(groupId, handle);
    setBusy(false);
    if (r.ok) {
      setHandle("");
      setResult({ tone: "success", text: `Convite enviado para ${r.displayName}. Vale ${GROUP_INVITATIONS.validDays} dias.` });
    } else {
      setResult({ tone: "error", text: INVITE_ERROR_TEXT[r.error] });
    }
  }

  return (
    <form onSubmit={submit} noValidate className="mt-8 border-t border-white/10 pt-6">
      <h3 className="text-body3 font-extrabold">Convidar pelo @</h3>
      <p className="mt-1 text-label2 text-fg-muted">A pessoa recebe o convite nas notificações e entra por lá.</p>
      <div className="mt-4 flex max-w-xl items-start gap-3">
        <TextField
          label="@ de quem você quer convidar"
          hideLabel
          placeholder="usuario"
          value={handle}
          onChange={(e) => {
            setHandle(e.target.value);
            setResult(null);
          }}
          error={result?.tone === "error" ? result.text : undefined}
          leading={<span aria-hidden className="text-fg-muted">@</span>}
          autoCapitalize="none"
          spellCheck={false}
          className="min-w-0 flex-1"
        />
        <Button type="submit" variant="outline" loading={busy} className="mt-0.5 shrink-0" icon={<Send size={16} />}>
          Convidar
        </Button>
      </div>
      {result?.tone === "success" ? (
        <p role="status" className="mt-3 text-label2 text-secondary-500">
          {result.text}
        </p>
      ) : null}
    </form>
  );
}
