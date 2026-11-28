import { AvatarStack } from "@/components/ui/Avatar";
import { Stat } from "@/components/ui/Stat";
import { Tag } from "@/components/ui/Tag";
import { listActiveMembers, listWeeksForGroup } from "@/data/repository";
import type { Group } from "@/domain/types";
import { formatLongDate } from "@/lib/format";
import { NextChartCountdown } from "./NextChartCountdown";

/**
 * Topo do grupo (redesign): nome, tagline e uma linha de informações (formato,
 * entradas, criação) no lugar de três etiquetas; à direita, Semanas, Próximo
 * chart e Membros. Mais baixo, para o chart aparecer mais cedo. "Plays/Semana"
 * muda com a categoria (regras › Plays da semana), por isso fica junto do chart.
 */
export function GroupHeader({ group }: { group: Group }) {
  const members = listActiveMembers(group);
  const weeks = listWeeksForGroup(group).length;
  return (
    <section aria-labelledby="grupo-titulo" className="mt-6 lg:mt-8">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div className="min-w-0 basis-full lg:basis-0 lg:flex-1">
          <h1
            id="grupo-titulo"
            title={group.name}
            className="line-clamp-3 font-display text-[1.75rem] leading-[1.05] font-extrabold break-words sm:text-[2.5rem] lg:text-[3rem]"
          >
            {group.name}
          </h1>
          {group.tagline ? <p className="mt-1.5 text-body3 text-fg-muted sm:text-base">{group.tagline}</p> : null}
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-label2 text-fg-subtle">
            <Tag>Top {group.chartSize}</Tag>
            {group.status === "draft" ? <Tag tone="warning">Rascunho</Tag> : null}
            <span>{group.entriesOpen ? "Entradas abertas" : "Entradas fechadas"}</span>
            <span aria-hidden className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">Criado em {formatLongDate(group.createdAt)}</span>
          </p>
        </div>
        <dl className="flex items-start gap-6 sm:gap-8">
          <div className="hidden sm:block">
            <dt className="sr-only">Semanas</dt>
            <dd>
              <Stat layout="label-first" size="md" label="Semanas" value={weeks} />
            </dd>
          </div>
          <div className="flex flex-col items-start gap-1 sm:items-center">
            <dt className="text-label2 text-fg-subtle">Próximo chart</dt>
            <dd>
              <NextChartCountdown />
            </dd>
          </div>
          <div className="flex flex-col items-start gap-1 sm:items-center">
            <dt className="text-label2 text-fg-subtle">Membros</dt>
            <dd>
              <AvatarStack people={members} size="sm" max={5} label={`${members.length} membros`} />
            </dd>
          </div>
        </dl>
      </div>
      {group.status === "draft" ? (
        <p className="mt-5 max-w-3xl rounded-xl border border-warning-500/40 bg-warning-500/10 px-4 py-2.5 text-label2 text-warning-200">
          <b className="text-warning-500">Chart de rascunho.</b> As semanas ainda não são definitivas: cada entrada de
          membro recalcula o chart até o administrador iniciar o grupo.
        </p>
      ) : null}
    </section>
  );
}
