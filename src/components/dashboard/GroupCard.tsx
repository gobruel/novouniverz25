import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { groupHref } from "@/components/group/group-url";
import { AvatarStack } from "@/components/ui/Avatar";
import { Tag } from "@/components/ui/Tag";
import { listActiveMembers, listWeeksForGroup } from "@/data/repository";
import { startsInFuture } from "@/domain/group-rules";
import type { Group } from "@/domain/types";
import { formatDayShort } from "@/lib/format";
import { cn } from "@/lib/cn";

function weekLabel(group: Group) {
  if (startsInFuture(group.startDate, new Date())) return `Começa em ${formatDayShort(group.startDate)}`;
  const n = listWeeksForGroup(group).length;
  return n > 0 ? `Semana #${n}` : "Primeira semana em andamento";
}

/** Card de grupo em "Seus grupos" (dashboard.jpeg). */
export function GroupCard({
  group,
  isPrimary,
  isAdmin,
  onSetPrimary,
}: {
  group: Group;
  isPrimary: boolean;
  isAdmin: boolean;
  onSetPrimary: () => void;
}) {
  const members = listActiveMembers(group);
  return (
    <article
      className={cn(
        "flex min-h-[20rem] flex-col rounded-lg border p-6 sm:p-8",
        isPrimary ? "border-primary-500 bg-primary-950/40" : "border-fg-muted/50 bg-bg",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-body3 text-primary-200">{weekLabel(group)}</span>
        <AvatarStack people={members} size="sm" max={4} label={`${members.length} membros`} />
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {group.status === "draft" ? <Tag tone="warning">Rascunho</Tag> : null}
        {isAdmin ? <Tag tone="neutral">Administrador</Tag> : null}
        {!group.entriesOpen ? <Tag tone="neutral">Entradas fechadas</Tag> : null}
      </div>
      <h3 className="mt-6 line-clamp-2 text-h3 break-words" title={group.name}>
        <Link href={groupHref(group.slug)} className="rounded-sm hover:text-secondary-500 focus-visible:outline-2 focus-visible:outline-secondary-500">
          {group.name}
        </Link>
      </h3>
      {group.tagline ? <p title={group.tagline} className="mt-3 line-clamp-2 text-body3 text-fg/90">{group.tagline}</p> : null}
      {/* dashboard.jpeg: "Abrir grupo" à esquerda e "Principal"/"Definir como principal" à direita, na mesma linha. */}
      <div className="mt-auto flex items-center justify-between gap-3 pt-8">
        <Link
          href={groupHref(group.slug)}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-secondary-500 px-4 text-label2 font-medium text-neutral-950 hover:bg-secondary-200"
        >
          Abrir grupo <ArrowUpRight aria-hidden size={16} />
        </Link>
        {isPrimary ? (
          <span className="text-label2 font-medium whitespace-nowrap text-secondary-500">Principal</span>
        ) : (
          <button
            type="button"
            onClick={onSetPrimary}
            className="min-w-0 text-right text-label2 font-medium text-fg-muted transition-colors hover:text-secondary-500"
          >
            Definir como principal
          </button>
        )}
      </div>
    </article>
  );
}

/** "Criar novo grupo" (dashboard.jpeg, à direita dos cards). */
export function CreateGroupTile({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group flex min-h-[20rem] flex-col items-center justify-center gap-4 rounded-lg border border-dashed border-fg-muted/30 text-fg-muted transition-colors hover:border-secondary-500 hover:text-secondary-500 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-fg-muted/30 disabled:hover:text-fg-muted lg:border-transparent"
    >
      <span className="inline-flex size-20 items-center justify-center rounded-full border-4 border-current">
        <Plus aria-hidden size={40} />
      </span>
      <span className="text-h4 font-medium">Criar novo grupo</span>
    </button>
  );
}
