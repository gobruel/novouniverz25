import { Share2 } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Stat } from "@/components/ui/Stat";
import type { ProfileSummary } from "@/data/personal-chart";
import type { User } from "@/domain/types";
import { formatLongDate, formatNumber } from "@/lib/format";

/**
 * Topo do perfil (perfil de usuário.jpeg): membro desde, nome, @usuário,
 * Plays/Semana, Grupos, Editar perfil e Compartilhar (em breve).
 */
export function ProfileHeader({ user, summary, onEdit }: { user: User; summary: ProfileSummary; onEdit: () => void }) {
  return (
    <section aria-labelledby="perfil-titulo" className="mt-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-8 lg:mt-12">
      <div className="flex min-w-0 flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-7">
        <Avatar person={user} size="lg" className="size-20 shrink-0 text-2xl ring-0 sm:size-32 sm:text-4xl" />
        <div className="min-w-0">
          {user.memberSince ? (
            <p className="font-mono text-label2 text-fg/90">Membro desde {formatLongDate(user.memberSince)}</p>
          ) : null}
          <h1
            id="perfil-titulo"
            title={user.displayName}
            className="mt-1 line-clamp-2 font-display text-[2rem] leading-[1.05] font-extrabold break-words sm:text-[3rem] lg:text-[4rem]"
          >
            {user.displayName}
          </h1>
          {user.handle ? (
            <p title={`@${user.handle}`} className="mt-1 truncate text-body1 text-fg/80">
              @{user.handle}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-10 gap-y-6">
        <div className="flex items-start gap-8 sm:gap-10">
          <Stat
            layout="label-first"
            size="lg"
            label="Plays/Semana"
            value={summary.weekPlays === null ? "–" : formatNumber(summary.weekPlays)}
          />
          <Stat layout="label-first" size="lg" label="Grupos" value={summary.groupCount} />
        </div>
        <div className="flex flex-wrap gap-2.5 sm:flex-col">
          <Button variant="outline" size="sm" onClick={onEdit}>
            Editar perfil
          </Button>
          <Button size="sm" disabled title="Compartilhar perfil (em breve)">
            <Share2 aria-hidden size={14} /> Compartilhar
          </Button>
        </div>
      </div>
    </section>
  );
}
