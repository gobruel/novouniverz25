import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { groupHref } from "@/components/group/group-url";
import { AvatarStack } from "@/components/ui/Avatar";
import { Tag } from "@/components/ui/Tag";
import { listActiveMembers, listWeeksForGroup } from "@/data/repository";
import { localDay } from "@/domain/group-rules";
import type { Group } from "@/domain/types";
import { formatDayShort } from "@/lib/format";
import { cn } from "@/lib/cn";

function weekLabel(group: Group) {
  if (group.startDate > localDay(new Date())) return `Começa em ${formatDayShort(group.startDate)}`;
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
        "flex min-h-[16rem] flex-col rounded-card border p-6",
        isPrimary ? "border-primary-500/70 bg-surface" : "border-border bg-surface",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-body3 text-primary-300">{weekLabel(group)}</span>
        <AvatarStack people={members} size="sm" max={4} label={`${members.length} membros`} />
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {group.status === "draft" ? <Tag tone="warning">Rascunho</Tag> : null}
        {isAdmin ? <Tag tone="neutral">Administrador</Tag> : null}
        {!group.entriesOpen ? <Tag tone="neutral">Entradas fechadas</Tag> : null}
      </div>
      <h3 className="mt-5 line-clamp-2 text-h3 break-words" title={group.name}>
        {group.name}
      </h3>
      {group.tagline ? <p title={group.tagline} className="mt-2 line-clamp-2 text-body3 text-fg-muted">{group.tagline}</p> : null}
      {/* dashboard.jpeg: "Abrir grupo" à esquerda e "Principal"/"Definir como principal" à direita, na mesma linha. */}
      <div className="mt-auto flex items-center justify-between gap-3 pt-6">
        <Link
          href={groupHref(group.slug)}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-secondary-500 px-4 text-label2 font-medium text-neutral-950 hover:bg-secondary-200"
        >
          Abrir grupo <ArrowUpRight aria-hidden size={16} />
        </Link>
        {isPrimary ? (
          <span className="text-label2 font-semibold whitespace-nowrap text-primary-300">Principal</span>
        ) : (
          <button
            type="button"
            onClick={onSetPrimary}
            className="min-w-0 text-right text-label2 font-medium text-fg-muted transition-colors hover:text-fg"
          >
            Definir como principal
          </button>
        )}
      </div>
    </article>
  );
}
