import { AvatarStack } from "@/components/ui/Avatar";
import { Stat } from "@/components/ui/Stat";
import { Tag } from "@/components/ui/Tag";
import { listActiveMembers, listWeeksForGroup } from "@/data/repository";
import type { Group } from "@/domain/types";
import { formatLongDate } from "@/lib/format";
import { NextChartCountdown } from "./NextChartCountdown";
import { CopyInviteButton } from "./CopyInviteButton";

/**
 * Topo do grupo (grupo.jpeg): nome, tagline, criação, semanas e membros.
 * "Plays/Semana" muda com a categoria (regras › Plays da semana), por isso
 * fica junto do chart, ao lado de Estreias/Subiram/Saíram. "Próxima atualização"
 * conta até a semana fechar (sexta 00h de Brasília).
 */
export function GroupHeader({ group }: { group: Group }) {
  const members = listActiveMembers(group);
  const weeks = listWeeksForGroup(group).length;
  return (
    <section aria-labelledby="grupo-titulo" className="mt-8 lg:mt-12">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Tag>Top {group.chartSize}</Tag>
        {group.status === "draft" ? <Tag tone="warning">Rascunho</Tag> : null}
        {!group.entriesOpen ? <Tag tone="neutral">Entradas fechadas</Tag> : null}
        <span className="font-mono text-label2 text-fg/90">Criado em {formatLongDate(group.createdAt)}</span>
        <CopyInviteButton group={group} />
      </div>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div className="min-w-0 basis-full lg:basis-0 lg:flex-1">
          <h1
            id="grupo-titulo"
            title={group.name}
            className="line-clamp-3 font-display text-[2rem] leading-[1.05] font-extrabold break-words sm:text-[3rem] lg:text-[4rem]"
          >
            {group.name}
          </h1>
          {group.tagline ? <p className="mt-2 text-base text-fg-muted sm:text-lg">{group.tagline}</p> : null}
        </div>
        <div className="flex items-start gap-5 sm:gap-10">
          <Stat layout="label-first" size="lg" label="Semanas" value={weeks} />
          <div className="flex flex-col items-center gap-1.5">
            <span className="font-mono text-xs whitespace-nowrap text-fg-muted sm:text-body3">Próxima atualização</span>
            <NextChartCountdown />
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <span className="font-mono text-body3 text-fg-muted">Membros</span>
            <AvatarStack people={members} size="sm" max={5} label={`${members.length} membros`} />
          </div>
        </div>
      </div>
      {group.status === "draft" ? (
        <p className="mt-6 max-w-3xl rounded-xl border border-warning-500/50 bg-warning-950/60 px-4 py-2.5 text-label2 text-warning-200">
          <b className="text-warning-500">Chart de rascunho.</b> As semanas ainda não são definitivas: cada entrada de
          membro recalcula o chart até o administrador iniciar o grupo.
        </p>
      ) : null}
    </section>
  );
}
