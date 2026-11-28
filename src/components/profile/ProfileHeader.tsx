import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Stat } from "@/components/ui/Stat";
import type { ProfileSummary } from "@/data/personal-chart";
import type { User } from "@/domain/types";
import { ProfileIdentity } from "./ProfileIdentity";
import { formatNumber } from "@/lib/format";

/**
 * Topo do perfil (perfil de usuário.jpeg): membro desde, nome, @usuário,
 * Plays/Semana, Grupos, Editar perfil e Compartilhar (em breve).
 */
export function ProfileHeader({ user, summary, onEdit }: { user: User; summary: ProfileSummary; onEdit: () => void }) {
  return (
    <section aria-labelledby="perfil-titulo" className="mt-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-8 lg:mt-12">
      <ProfileIdentity user={user} titleId="perfil-titulo" />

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
