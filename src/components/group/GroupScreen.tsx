"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSyncExternalStore, useEffect } from "react";
import { ArrowLeft, Lock, SearchX } from "lucide-react";
import { GroupSwitcher } from "@/components/dashboard/GroupSwitcher";
import { SimulationBar } from "@/components/dashboard/SimulationBar";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { UserMenu } from "@/components/layout/UserMenu";
import { startPageLoading } from "@/components/layout/PageLoadingBar";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Spinner";
import { Tabs } from "@/components/ui/Tabs";
import { useMockDbReady } from "@/data/use-mock-db";
import { getCurrentUserId, getGroup, getGroupBySlug, getPrimaryGroupId, getUser, listGroupsForUser } from "@/data/repository";
import { isActiveMember } from "@/domain/group-rules";
import { cn } from "@/lib/cn";
import { getSimulatedChartFailure, setSimulatedChartFailure, subscribeSimulatedChartFailure } from "@/services/charts";
import { setPrimaryGroup } from "@/services/session";
import { isSlugResolved, lookupGroupSlug } from "@/data/remote-store";
import { isSupabaseMode } from "@/lib/supabase";
import { ChartTab } from "./ChartTab";
import { ComingSoonTab } from "./ComingSoonTab";
import { GroupHeader } from "./GroupHeader";
import { MembersTab } from "./MembersTab";
import { SettingsTab } from "./SettingsTab";
import { groupHref, parseTab, type GroupTab } from "./group-url";

const TAB_LABEL: Record<GroupTab, string> = {
  chart: "Charts",
  feed: "Feed",
  conquistas: "Conquistas",
  membros: "Membros",
  configuracao: "Configuração",
};

/** Tela de Grupo (grupo.jpeg + mapa-de-telas › Grupo). */
export function GroupScreen({ slug }: { slug: string }) {
  const ready = useMockDbReady();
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

  // Modo Supabase: quem não participa não lê o grupo; o banco só diz se ele existe.
  useEffect(() => {
    if (isSupabaseMode && ready) void lookupGroupSlug(slug);
  }, [ready, slug]);

  if (!ready || (isSupabaseMode && !isSlugResolved(slug))) return <GroupLoading />;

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
      <SimulationBar key={`sim-${userId}`} extra={<ChartFailureToggle />} />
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
            <div className="mt-12 lg:mt-16">
              <Tabs
                label="Seções do grupo"
                idPrefix="grupo"
                value={tab}
                onChange={(t) => setParams({ aba: t === "chart" ? null : t })}
                items={(Object.keys(TAB_LABEL) as GroupTab[]).map((value) => ({ value, label: TAB_LABEL[value] }))}
              />
            </div>
            <div id={`grupo-panel-${tab}`} role="tabpanel" aria-labelledby={`grupo-tab-${tab}`} className="pt-8 lg:pt-10">
              {tab === "chart" && (
                <ChartTab
                  key={group.id}
                  group={group}
                  params={params}
                  onParamsChange={setParams}
                />
              )}
              {tab === "feed" && <ComingSoonTab kind="feed" />}
              {tab === "conquistas" && <ComingSoonTab kind="conquistas" />}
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

/** Modo simulado: força a falha na leitura do chart. */
export function ChartFailureToggle() {
  const on = useSyncExternalStore(subscribeSimulatedChartFailure, getSimulatedChartFailure, () => false);
  return (
    <label className="flex cursor-pointer items-center gap-2">
      <input
        type="checkbox"
        checked={on}
        onChange={(e) => setSimulatedChartFailure(e.target.checked)}
        className="accent-info-500"
      />
      Simular erro no chart
    </label>
  );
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
