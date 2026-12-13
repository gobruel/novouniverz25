"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { ArrowLeft, Lock, SearchX } from "lucide-react";
import { GroupSwitcher } from "@/components/dashboard/GroupSwitcher";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { UserMenu } from "@/components/layout/UserMenu";
import { startPageLoading } from "@/components/layout/PageLoadingBar";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Spinner";
import { Tabs } from "@/components/ui/Tabs";
import { useStoreReady } from "@/data/use-store";
import { getCurrentUserId, getGroup, getGroupBySlug, getPrimaryGroupId, getUser, listGroupsForUser } from "@/data/repository";
import { isActiveMember } from "@/domain/group-rules";
import { cn } from "@/lib/cn";
import { setPrimaryGroup } from "@/services/session";
import { isSlugResolved, lookupGroupSlug } from "@/data/remote-store";
import { ChartTab } from "./ChartTab";
import { GroupAchievementsTab } from "./Achievements";
import { AlmanacTab } from "./AlmanacTab";
import { FeedTab } from "./FeedTab";
import { GroupHeader } from "./GroupHeader";
import { MembersTab } from "./MembersTab";
import { SettingsTab } from "./SettingsTab";
import { CATEGORY_PARAM, groupHref, parseTab, type GroupTab } from "./group-url";
import { groupAlmanacSource } from "@/data/almanac";
import { retryGroupCharts, useGroupCharts } from "@/data/use-history";
import type { Group } from "@/domain/types";
import { ChartError, ChartListSkeleton } from "./ChartStates";

const TAB_LABEL: Record<GroupTab, string> = {
  chart: "Charts",
  feed: "Feed",
  conquistas: "Conquistas",
  almanaque: "Almanaque",
  membros: "Membros",
  configuracao: "Configuração",
};

/** Tela de Grupo (grupo.jpeg + mapa-de-telas › Grupo). */
export function GroupScreen({ slug }: { slug: string }) {
  const ready = useStoreReady();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  /** Troca um parâmetro da URL sem empilhar histórico nem rolar a página. */
  function setParams(change: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(change)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  // Quem não participa não lê o grupo; o banco só diz se ele existe.
  useEffect(() => {
    if (ready) void lookupGroupSlug(slug);
  }, [ready, slug]);

  if (!ready || !isSlugResolved(slug)) return <GroupLoading />;

  const userId = getCurrentUserId();
  const user = getUser(userId);
  const myGroups = listGroupsForUser(userId);
  const primaryId = getPrimaryGroupId(userId);
  const group = getGroupBySlug(slug);
  const tab = parseTab(params.get("aba"));

  function openGroup(groupId: string) {
    setPrimaryGroup(userId, groupId);
    const target = getGroup(groupId);
    if (target && target.slug !== slug) {
      startPageLoading();
      router.push(groupHref(target.slug));
    }
  }

  return (
    <>
      <Header
        homeHref="/dashboard"
        actions={
          <>
            {myGroups.length > 0 && primaryId ? (
              <GroupSwitcher groups={myGroups} value={group && isActiveMember(group, userId) ? group.id : primaryId} onChange={openGroup} />
            ) : null}
          </>
        }
        avatar={user ? <UserMenu user={user} /> : null}
      />
      <main key={userId} className="mx-auto w-full max-w-7xl flex-1 px-4 pt-8 pb-20 sm:px-8 lg:px-16 lg:pt-12">
        <Link href="/dashboard" className={cn(buttonClasses("ghost", "sm"), "gap-1.5")}>
          <ArrowLeft aria-hidden size={14} /> Voltar para grupos
        </Link>

        {!group ? (
          <EmptyState
            className="mt-12"
            icon={<SearchX size={36} />}
            title="Grupo não encontrado"
            description="O endereço pode estar errado, ou o grupo foi excluído pelo administrador."
          />
        ) : !isActiveMember(group, userId) ? (
          <EmptyState
            className="mt-12"
            icon={<Lock size={36} />}
            title="Este grupo é privado"
            description="Só quem participa vê o chart. Para entrar, peça o convite (código ou link) a alguém do grupo."
          />
        ) : (
          <>
            <GroupHeader group={group} />
            <div className="mt-10 lg:mt-12">
              <Tabs
                label="Seções do grupo"
                idPrefix="grupo"
                value={tab}
                onChange={(t) => setParams({ aba: t === "chart" ? null : t })}
                items={(Object.keys(TAB_LABEL) as GroupTab[]).map((value) => ({ value, label: TAB_LABEL[value] }))}
              />
            </div>
            <div id={`grupo-panel-${tab}`} role="tabpanel" aria-labelledby={`grupo-tab-${tab}`} className="pt-6 lg:pt-8">
              {tab === "chart" && (
                <ChartsGate group={group}>
                <ChartTab
                  key={group.id}
                  group={group}
                  params={params}
                  onParamsChange={setParams}
                />
                </ChartsGate>
              )}
              {tab === "feed" && (
                <ChartsGate group={group}>
                  <FeedTab key={group.id} group={group} userId={userId} />
                </ChartsGate>
              )}
              {tab === "conquistas" && <GroupAchievementsTab key={group.id} group={group} userId={userId} />}
              {tab === "almanaque" && (
                <ChartsGate group={group}>
                  <AlmanacTab
                    source={groupAlmanacSource(group)}
                    weekHref={(weekId, cat) => `/grupo/${group.slug}?categoria=${CATEGORY_PARAM[cat]}&semana=${weekId}`}
                  />
                </ChartsGate>
              )}
              {tab === "membros" && <MembersTab group={group} userId={userId} />}
              {tab === "configuracao" && (
                <SettingsTab
                  key={group.id}
                  group={group}
                  userId={userId}
                  onLeft={() => {
                    startPageLoading();
                    router.push("/dashboard");
                  }}
                />
              )}
            </div>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}

/**
 * Abas que leem o chart: no rascunho ele é calculado com o histórico de todos os membros,
 * que chega depois da primeira tela. Enquanto isso, esqueleto só no conteúdo da aba.
 */
function ChartsGate({ group, children }: { group: Group; children: React.ReactNode }) {
  const state = useGroupCharts([group]);
  if (state === "loading") return <ChartListSkeleton />;
  if (state === "error") {
    return <ChartError message="Ops. Estamos enfrentando um problema." onRetry={() => void retryGroupCharts([group]).catch(() => undefined)} />;
  }
  return <>{children}</>;
}

function GroupLoading() {
  return (
    <>
      <Header homeHref="/dashboard" />
      <main aria-busy className="mx-auto w-full max-w-7xl flex-1 px-4 pt-12 pb-20 sm:px-8 lg:px-16">
        <span className="sr-only">Carregando o grupo…</span>
        <Skeleton className="h-8 w-44 rounded-full" />
        <Skeleton className="mt-10 h-16 w-2/3 max-w-lg" />
        <Skeleton className="mt-4 h-6 w-1/3 max-w-xs" />
        <Skeleton className="mt-16 h-10 w-full max-w-2xl" />
        <div className="mt-10 space-y-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
