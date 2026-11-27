"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { GroupSwitcher } from "@/components/dashboard/GroupSwitcher";
import { SimulationBar } from "@/components/dashboard/SimulationBar";
import { ComingSoonTab } from "@/components/group/ComingSoonTab";
import { ChartFailureToggle } from "@/components/group/GroupScreen";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { startPageLoading } from "@/components/layout/PageLoadingBar";
import { UserMenu } from "@/components/layout/UserMenu";
import { buttonClasses } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Spinner";
import { Tabs } from "@/components/ui/Tabs";
import { profileSummary } from "@/data/personal-chart";
import { getCurrentUserId, getPrimaryGroupId, getUser, listGroupsForUser } from "@/data/repository";
import { useMockDbReady } from "@/data/use-mock-db";
import { cn } from "@/lib/cn";
import { setPrimaryGroup } from "@/services/session";
import { FriendsTab } from "./FriendsTab";
import { PersonalChartTab } from "./PersonalChartTab";
import { ProfileHeader } from "./ProfileHeader";
import { ProfileSettingsTab } from "./ProfileSettingsTab";
import { PROFILE_TABS, parseProfileTab, type ProfileTab } from "./profile-url";

const TAB_LABEL: Record<ProfileTab, string> = {
  chart: "Charts",
  conquistas: "Conquistas",
  amigos: "Amigos",
  configuracao: "Configuração",
};

/** Perfil pessoal (perfil de usuário.jpeg + mapa-de-telas › Perfil pessoal). */
export function ProfileScreen() {
  const ready = useMockDbReady();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  function setParams(change: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(change)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  if (!ready) return <ProfileLoading />;

  const userId = getCurrentUserId();
  const user = getUser(userId);
  if (!user) return <ProfileLoading />;
  const myGroups = listGroupsForUser(userId);
  const primaryId = getPrimaryGroupId(userId);
  const summary = profileSummary(user);
  const tab = parseProfileTab(params.get("aba"));

  function openSettings(editing = false) {
    setParams({ aba: "configuracao", editar: editing ? "1" : null, categoria: null, semana: null });
  }

  return (
    <>
      <Header
        homeHref="/dashboard"
        actions={
          myGroups.length > 0 && primaryId ? (
            <GroupSwitcher groups={myGroups} value={primaryId} onChange={(id) => setPrimaryGroup(userId, id)} />
          ) : null
        }
        avatar={<UserMenu user={user} />}
      />
      <SimulationBar key={`sim-${userId}`} extra={<ChartFailureToggle />} />
      <main key={userId} className="mx-auto w-full max-w-7xl flex-1 px-4 pt-8 pb-20 sm:px-8 lg:px-16 lg:pt-12">
        <Link href="/dashboard" aria-label="Voltar para grupos" className={cn(buttonClasses("ghost", "sm"), "w-12")}>
          <ArrowLeft aria-hidden size={14} />
        </Link>

        <ProfileHeader user={user} summary={summary} onEdit={() => openSettings(true)} />

        <div className="mt-12 lg:mt-16">
          <Tabs
            label="Seções do perfil"
            idPrefix="perfil"
            value={tab}
            onChange={(t) => setParams({ aba: t === "chart" ? null : t, editar: null })}
            items={PROFILE_TABS.map((value) => ({ value, label: TAB_LABEL[value] }))}
          />
        </div>
        <div id={`perfil-panel-${tab}`} role="tabpanel" aria-labelledby={`perfil-tab-${tab}`} className="pt-8 lg:pt-10">
          {tab === "chart" && (
            <PersonalChartTab
              user={user}
              summary={summary}
              params={params}
              onParamsChange={setParams}
              onOpenSettings={() => openSettings()}
            />
          )}
          {tab === "conquistas" && <ComingSoonTab kind="conquistas-perfil" />}
          {tab === "amigos" && <FriendsTab user={user} />}
          {tab === "configuracao" && (
            <ProfileSettingsTab
              key={`${user.id}-${params.get("editar") ?? ""}`}
              user={user}
              startEditing={params.get("editar") === "1"}
              onDeleted={() => {
                startPageLoading();
                router.push("/");
              }}
            />
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

function ProfileLoading() {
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
        <Skeleton className="mt-16 h-10 w-full max-w-2xl" />
        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="aspect-square w-full" />
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
