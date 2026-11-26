import { Avatar, AvatarStack } from "@/components/ui/Avatar";
import { CoverImage } from "@/components/ui/CoverImage";
import { MovementBadge } from "@/components/ui/MovementBadge";
import { Stat } from "@/components/ui/Stat";
import { Tag } from "@/components/ui/Tag";
import { Logo } from "@/components/brand/Logo";
import { getItem, getUser } from "@/data/repository";
import { demoPreview } from "@/data/landing";
import { cn } from "@/lib/cn";

const tabs = ["Charts", "Feed", "Conquistas", "Membros", "Configuração"];

/**
 * Demonstração visual do produto (home.jpeg): miniatura da tela de Grupo,
 * montada com os próprios componentes. Decorativa para leitores de tela.
 */
export function ProductPreview() {
  const members = demoPreview.memberIds.map((id) => getUser(id)!).filter(Boolean);
  return (
    <div aria-hidden className="pointer-events-none relative mx-auto max-w-6xl text-left select-none">
      <div className="rounded-t-3xl border-x-[10px] border-t-[10px] border-[#140027] bg-bg shadow-[0_-10px_80px_-10px] shadow-primary-500/70">
        <div className="flex items-center justify-between px-5 py-4 sm:px-10">
          <Logo className="text-base sm:text-xl" />
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full border border-fg-muted/40 px-3 py-1.5 text-[10px] sm:inline">
              Grupo principal: <b className="text-primary-200">{demoPreview.groupName}</b>
            </span>
            <Avatar person={members[0]} size="sm" />
          </div>
        </div>

        <div className="px-5 pb-10 sm:px-20">
          <div className="flex items-center gap-2">
            <Tag>Grupo 01</Tag>
          </div>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-h3 sm:text-[3rem] sm:leading-none">{demoPreview.groupName}</p>
              <p className="mt-1 text-body3 text-fg-muted">{demoPreview.groupTagline}</p>
            </div>
            <div className="hidden items-end gap-8 sm:flex">
              <Stat value={demoPreview.stats.weeks} label="Semanas" layout="label-first" />
              <Stat value={demoPreview.stats.playsPerWeek} label="Plays/Semana" layout="label-first" />
              <div className="flex flex-col items-center gap-1">
                <span className="font-mono text-body3 text-fg-muted">Membros</span>
                <AvatarStack people={members} size="xs" />
              </div>
            </div>
          </div>

          <div className="mt-8 flex gap-6 overflow-hidden border-b border-white/5 text-label2 font-bold uppercase sm:text-label1">
            {tabs.map((t, i) => (
              <span key={t} className={cn("shrink-0 pb-2", i === 0 ? "border-b-2 border-primary-500 text-fg" : "text-fg-muted")}>
                {t}
              </span>
            ))}
          </div>

          <p className="mt-6 text-h3">
            Semana <span className="text-primary-500">#{demoPreview.weekNumber}</span>
          </p>
          <p className="font-mono text-label2 text-fg-muted">{demoPreview.weekRange}</p>

          <ul className="mt-6 flex flex-col gap-4">
            {demoPreview.rows.slice(0, 3).map((row) => {
              const item = getItem(row.itemId)!;
              return (
                <li key={row.itemId} className="flex items-center gap-4">
                  <div className="flex w-10 flex-col items-center gap-1">
                    <span className="text-h4">{row.position}</span>
                    <MovementBadge movement={row.movement} delta={row.delta} />
                  </div>
                  <CoverImage category="artist" alt={item.name} src={item.imageUrl} className="w-14 sm:w-20" />
                  <span className="min-w-0 flex-1 truncate text-body2">{item.name}</span>
                  <div className="hidden gap-6 sm:flex">
                    <Stat value={row.plays} label="Plays" size="sm" />
                    <Stat value={row.points} label="Pontos" size="sm" />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      {/* Esmaecimento da parte de baixo, como no Figma */}
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-b from-transparent to-bg" />
    </div>
  );
}
