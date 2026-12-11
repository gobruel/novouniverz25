"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowLeft, Ban, Lock, Music2, SearchX } from "lucide-react";
import { GroupSwitcher } from "@/components/dashboard/GroupSwitcher";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { UserMenu } from "@/components/layout/UserMenu";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { getCurrentUserId, getPrimaryGroupId, getUser, listGroupsForUser } from "@/data/repository";
import { readVisitedProfile } from "@/data/social";
import { useStoreReady } from "@/data/use-store";
import { cn } from "@/lib/cn";
import { formatWeekRange } from "@/lib/format";
import { setPrimaryGroup } from "@/services/session";
import { isHandleResolved, lookupHandle } from "@/data/remote-store";
import { CATEGORIES } from "@/data/categories";
import { PreviewTopRow } from "./PreviewTopRow";
import { accentOf } from "@/data/profile-look";
import { VisitedHeader, VisitedTabs, VisitedLoading } from "./VisitedProfileParts";
import { TopFiveColumn, VisitedSidebar } from "./VisitedSidebar";

/**
 * Perfil visitado (perfil de usuário - visitado.jpeg + mapa-de-telas › Perfil visitado).
 * Completo para quem divide um grupo ativo ou é amigo; os demais veem só nome, @ e o botão de amizade.
 * Também abre sem login (decidido em 27/11/2026): o visitante vê a mesma prévia e o convite para criar conta.
 */
export function VisitedProfileScreen({ handle }: { handle: string }) {
  const ready = useStoreReady();
  const router = useRouter();
  // "" = visitante sem login.
  const viewerId = ready ? getCurrentUserId() : null;
  const visitor = viewerId === "";
  // Quem não aparece nas leituras da pessoa é buscado pelo @ (prévia pública).
  const resolved = ready && isHandleResolved(handle);
  const result = ready && viewerId !== null && resolved ? readVisitedProfile(viewerId, handle) : null;

  useEffect(() => {
    if (ready) void lookupHandle(handle);
  }, [ready, handle]);

  useEffect(() => {
    if (result?.status === "self") router.replace("/perfil");
  }, [result?.status, router]);

  if (!ready || viewerId === null || !result || result.status === "self") return <VisitedLoading />;
  const viewer = visitor ? undefined : getUser(viewerId);
  const myGroups = visitor ? [] : listGroupsForUser(viewerId);
  const primaryId = visitor ? null : getPrimaryGroupId(viewerId);

  return (
    <>
      <Header
        homeHref={visitor ? "/" : "/dashboard"}
        actions={
          visitor ? (
            <Link href="/entrar" className={buttonClasses("ghost", "sm")}>
              Entrar
            </Link>
          ) : myGroups.length > 0 && primaryId ? (
            <GroupSwitcher groups={myGroups} value={primaryId} onChange={(id) => setPrimaryGroup(viewerId, id)} />
          ) : null
        }
        avatar={viewer ? <UserMenu user={viewer} /> : null}
      />
      <main key={viewerId} className="relative mx-auto w-full max-w-7xl flex-1 px-4 pt-4 pb-20 sm:px-8 lg:px-16 lg:pt-6">
        <button type="button" onClick={() => router.back()} aria-label="Voltar" className={cn(buttonClasses("ghost", "sm"), "relative z-10 w-12 bg-bg/70 backdrop-blur-sm")}>
          <ArrowLeft aria-hidden size={14} />
        </button>

        {result.status === "not-found" ? (
          <EmptyState
            className="mt-12"
            icon={<SearchX size={36} />}
            title="Perfil não encontrado"
            description="O @ pode estar errado, ou a conta foi apagada."
          />
        ) : (
          <>
            <VisitedHeader
              user={result.user}
              viewerId={viewerId}
              friend={result.friend}
              friendshipId={result.friendshipId}
              block={result.block}
              canRequest={result.canRequest}
              weekPlays={result.status === "ok" ? result.summary.weekPlays : null}
              groupCount={result.status === "ok" ? result.summary.groupCount : null}
            />
            {result.status === "restricted" && result.block === "none" && result.user.previewTop ? (
              <PreviewTopRow top={result.user.previewTop} name={result.user.displayName} />
            ) : null}
            {result.status === "restricted" && visitor ? (
              <EmptyState
                className="mt-12"
                icon={<Lock size={36} />}
                title={`Quer ver os charts de ${result.user.displayName}?`}
                description="Crie sua conta no UNIVER25 e adicione como amigo. Os charts e o Match aparecem para amigos e para quem divide um grupo."
                action={
                  <div className="flex flex-wrap justify-center gap-3">
                    <Link href="/cadastro" className={buttonClasses("primary", "md")}>
                      Criar conta
                    </Link>
                    <Link href={`/entrar?voltar=${encodeURIComponent(`/perfil/${result.user.handle}`)}`} className={buttonClasses("ghost", "md")}>
                      Já tenho conta
                    </Link>
                  </div>
                }
              />
            ) : result.status === "restricted" && result.block === "blocked" ? (
              <EmptyState
                className="mt-12"
                icon={<Ban size={36} />}
                title={`Você bloqueou ${result.user.displayName}`}
                description="Enquanto o bloqueio durar, nenhum dos dois vê o perfil completo do outro nem pode mandar pedidos. Se vocês dividem um grupo, o chart continua igual."
              />
            ) : result.status === "restricted" ? (
              <EmptyState
                className="mt-12"
                icon={<Lock size={36} />}
                title="Perfil visível para amigos"
                description={`Só quem divide um grupo com ${result.user.displayName} ou é amigo vê os charts e o Match.`}
              />
            ) : (
              <div className="mt-12 lg:mt-16 lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_17rem]">
                <VisitedTabs userId={result.user.id}>
                <section aria-labelledby="top5-titulo">
                  {result.top.week ? (
                    <div className="mb-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h2 id="top5-titulo" className="font-display text-[1.5rem] leading-tight font-extrabold sm:text-[1.75rem]">
                        O #1 da semana
                      </h2>
                      <span className="font-mono text-label2 text-fg-muted">{formatWeekRange(result.top.week.start, result.top.week.end)}</span>
                    </div>
                  ) : (
                    <h2 id="top5-titulo" className="sr-only">Top 5</h2>
                  )}
                  {result.hasHistory && result.top.week ? (
                    <ul className="grid gap-10 sm:grid-cols-3 sm:gap-5">
                      {CATEGORIES.map((c) => (
                        <li key={c}>
                          <TopFiveColumn category={c} entries={result.top.lists[c]} accent={accentOf(result.user.look?.accent)} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <EmptyState
                      icon={<Music2 size={36} />}
                      title="Poxa, nenhum dado ainda"
                      description={`${result.user.displayName} ainda não tem nenhuma semana fechada.`}
                    />
                  )}
                </section>
                </VisitedTabs>
                <VisitedSidebar
                  shared={result.shared}
                  match={result.match}
                  friend={result.friend}
                  myGroups={myGroups}
                  target={result.user}
                  viewerId={visitor ? null : viewerId}
                />
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
