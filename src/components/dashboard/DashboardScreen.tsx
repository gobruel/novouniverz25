"use client";

import { useRef, useState } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Avatar } from "@/components/ui/Avatar";
import { Skeleton } from "@/components/ui/Spinner";
import { useMockDbReady } from "@/data/use-mock-db";
import { getCurrentUserId, getGroup, getPrimaryGroupId, getUser, listGroupsForUser } from "@/data/repository";
import type { Group } from "@/domain/types";
import { setPrimaryGroup } from "@/services/session";
import { GroupSwitcher } from "./GroupSwitcher";
import { GroupsSection, type GroupsTab } from "./GroupsSection";
import { LastfmCard } from "./LastfmCard";
import { SimulationBar } from "./SimulationBar";
import { WeekSummary } from "./WeekSummary";

/** Dashboard (dashboard.jpeg + mapa-de-telas › Dashboard). */
export function DashboardScreen() {
  const ready = useMockDbReady();
  const [tab, setTab] = useState<GroupsTab>("list");
  const topRef = useRef<HTMLDivElement>(null);

  if (!ready) return <DashboardLoading />;

  const userId = getCurrentUserId();
  const user = getUser(userId);
  const groups = listGroupsForUser(userId);
  const primaryId = getPrimaryGroupId(userId);
  const primary = primaryId ? getGroup(primaryId) : undefined;

  function choose(groupId: string) {
    setPrimaryGroup(userId, groupId);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function onGroupAdded(group: Group) {
    setPrimaryGroup(userId, group.id);
    setTab("list");
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      <Header
        homeHref="/dashboard"
        actions={
          <>
            {groups.length > 0 && primaryId ? (
              <GroupSwitcher groups={groups} value={primaryId} onChange={(id) => setPrimaryGroup(userId, id)} />
            ) : null}
            {user ? <Avatar person={user} size="md" className="ring-0 sm:size-14" /> : null}
          </>
        }
      />
      {/* key: ao trocar de usuário simulado, os fluxos abertos recomeçam. */}
      <SimulationBar key={`sim-${userId}`} />
      <main key={userId} className="mx-auto w-full max-w-7xl flex-1 px-4 pt-10 pb-20 sm:px-8 lg:px-16 lg:pt-16">
        <div ref={topRef} className="scroll-mt-28" />
        {user ? (
          <div className="mb-10">
            <LastfmCard user={user} />
          </div>
        ) : null}
        {primary ? (
          <WeekSummary key={primary.id} group={primary} userId={userId} />
        ) : (
          <div>
            <h1 className="font-display text-h2">Oi, {user?.displayName.split(" ")[0] ?? "você"}!</h1>
            <p className="mt-2 text-body2 text-fg/90">Seus charts aparecem aqui quando você estiver em um grupo.</p>
          </div>
        )}
        <div className="mt-20 lg:mt-28">
          <GroupsSection
            userId={userId}
            groups={groups}
            primaryId={primaryId}
            tab={tab}
            onTabChange={setTab}
            onSetPrimary={choose}
            onGroupAdded={onGroupAdded}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}

function DashboardLoading() {
  return (
    <>
      <Header homeHref="/dashboard" />
      <main aria-busy className="mx-auto w-full max-w-7xl flex-1 px-4 pt-16 pb-20 sm:px-8 lg:px-16">
        <span className="sr-only">Carregando o Dashboard…</span>
        <Skeleton className="h-8 w-40 rounded-full" />
        <Skeleton className="mt-6 h-14 w-2/3 max-w-md" />
        <div className="mt-12 grid gap-6 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="aspect-square w-full" />
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
