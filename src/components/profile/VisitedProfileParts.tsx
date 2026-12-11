"use client";

import { useState, type ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Skeleton } from "@/components/ui/Spinner";
import { Stat } from "@/components/ui/Stat";
import { type BlockStatus, type FriendStatus } from "@/domain/social-rules";
import type { User } from "@/domain/types";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { FriendButton } from "./FriendButton";
import { ProfileIdentity } from "./ProfileIdentity";
import { ProfileCoverBand, accentRing } from "./ProfileLookParts";
import { ProfileAchievementsTab } from "@/components/group/Achievements";
import { Tabs } from "@/components/ui/Tabs";
import { coverOf } from "@/data/profile-look";

export function VisitedHeader({
  user,
  viewerId,
  friend,
  friendshipId,
  block,
  canRequest,
  weekPlays,
  groupCount,
}: {
  user: User;
  viewerId: string;
  friend: FriendStatus;
  friendshipId?: string;
  block: BlockStatus;
  canRequest: boolean;
  weekPlays: number | null;
  groupCount: number | null;
}) {
  const cover = groupCount !== null && Boolean(coverOf(user.look?.cover));
  return (
    <>
    {groupCount !== null ? <ProfileCoverBand look={user.look} /> : null}
    <section
      aria-labelledby="visitado-titulo"
      className={cn(
        "flex flex-wrap items-end justify-between gap-x-10 gap-y-8",
        cover ? "relative mt-20 px-2 sm:mt-32 sm:px-6" : "mt-8 lg:mt-12",
      )}
    >
      <ProfileIdentity user={user} titleId="visitado-titulo" showMemberSince={groupCount !== null} ringStyle={groupCount !== null ? accentRing(user.look) : undefined} />
      <div className="flex flex-wrap items-center gap-x-10 gap-y-6">
        {groupCount !== null ? (
          <div className="flex items-start gap-8 sm:gap-10">
            <Stat layout="label-first" size="lg" label="Plays/Semana" value={weekPlays === null ? "–" : formatNumber(weekPlays)} />
            <Stat layout="label-first" size="lg" label="Grupos" value={groupCount} />
          </div>
        ) : null}
        {viewerId ? (
          <FriendButton targetId={user.id} friend={friend} friendshipId={friendshipId} name={user.displayName} block={block} canRequest={canRequest} menu />
        ) : null}
      </div>
    </section>
    </>
  );
}

/** Abas do perfil visitado: Agora e Conquistas. Sem aba Charts (regras › decidido em 29/11/2026). */
export function VisitedTabs({ userId, children }: { userId: string; children: ReactNode }) {
  const [tab, setTab] = useState<"agora" | "conquistas">("agora");
  return (
    <div className="min-w-0">
      <Tabs
        label="Seções do perfil"
        idPrefix="visitado"
        value={tab}
        onChange={setTab}
        items={[
          { value: "agora", label: "Agora" },
          { value: "conquistas", label: "Conquistas" },
        ]}
      />
      <div id={`visitado-panel-${tab}`} role="tabpanel" aria-labelledby={`visitado-tab-${tab}`} className="pt-6 lg:pt-8">
        {tab === "agora" ? children : <ProfileAchievementsTab userId={userId} />}
      </div>
    </div>
  );
}

export function VisitedLoading() {
  return (
    <>
      <Header homeHref="/dashboard" />
      <main aria-busy className="mx-auto w-full max-w-7xl flex-1 px-4 pt-12 pb-20 sm:px-8 lg:px-16">
        <span className="sr-only">Carregando o perfil…</span>
        <div className="flex items-center gap-6">
          <Skeleton className="size-20 rounded-full sm:size-32" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-12 w-2/3 max-w-md" />
          </div>
        </div>
        <div className="mt-16 grid gap-6 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="aspect-square w-full" />
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
