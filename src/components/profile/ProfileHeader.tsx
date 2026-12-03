"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { ShareImageDialog, personalSharePreview } from "@/components/group/ExportShare";
import { Button } from "@/components/ui/Button";
import { Stat } from "@/components/ui/Stat";
import type { ProfileSummary } from "@/data/personal-chart";
import type { User } from "@/domain/types";
import { ProfileIdentity } from "./ProfileIdentity";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/cn";
import { coverOf } from "@/data/profile-look";
import { ProfileCoverBand, accentRing } from "./ProfileLookParts";

/**
 * Topo do perfil (perfil de usuário.jpeg): membro desde, nome, @usuário,
 * Plays/Semana, Grupos, Editar perfil e Compartilhar (link e imagem do chart pessoal).
 */
export function ProfileHeader({ user, summary, onEdit }: { user: User; summary: ProfileSummary; onEdit: () => void }) {
  const cover = Boolean(coverOf(user.look?.cover));
  const [shareOpen, setShareOpen] = useState(false);
  return (
    <>
    <ProfileCoverBand look={user.look} />
    <section
      aria-labelledby="perfil-titulo"
      className={cn(
        "flex flex-wrap items-end justify-between gap-x-10 gap-y-8",
        cover ? "relative mt-20 px-2 sm:mt-32 sm:px-6" : "mt-8 lg:mt-12",
      )}
    >
      <ProfileIdentity user={user} titleId="perfil-titulo" ringStyle={accentRing(user.look)} />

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
          <Button size="sm" onClick={() => setShareOpen(true)}>
            <Share2 aria-hidden size={14} /> Compartilhar
          </Button>
        </div>
      </div>
    </section>
    <ShareImageDialog preview={shareOpen ? personalSharePreview(user) : null} open={shareOpen} onClose={() => setShareOpen(false)} />
    </>
  );
}
