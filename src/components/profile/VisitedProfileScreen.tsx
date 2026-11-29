"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, Ban, Lock, Music2, SearchX } from "lucide-react";
import { GroupSwitcher } from "@/components/dashboard/GroupSwitcher";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { UserMenu } from "@/components/layout/UserMenu";
import { Button, buttonClasses } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Spinner";
import { Stat } from "@/components/ui/Stat";
import { getCurrentUserId, getPrimaryGroupId, getUser, listGroupsForUser } from "@/data/repository";
import { readVisitedProfile, type MatchView, type TopListEntry } from "@/data/social";
import { useStoreReady } from "@/data/use-store";
import { matchLabel, type BlockStatus, type FriendStatus } from "@/domain/social-rules";
import type { Category, Group, User } from "@/domain/types";
import { cn } from "@/lib/cn";
import { formatNumber, formatWeekRange } from "@/lib/format";
import { setPrimaryGroup } from "@/services/session";
import { isHandleResolved, lookupHandle } from "@/data/remote-store";
import { FriendButton } from "./FriendButton";
import { CATEGORIES, CATEGORY_LABEL } from "@/data/categories";
import { ProfileIdentity } from "./ProfileIdentity";
import { InviteToGroup } from "./InviteToGroup";
import { PreviewTopRow } from "./PreviewTopRow";
import { ProfileCoverBand, ProfileTrack, accentRing } from "./ProfileLookParts";
import { AchievementWall, LatestAchievements } from "@/components/group/Achievements";
import { Tabs } from "@/components/ui/Tabs";
import { accentOf, coverOf, type AccentOption } from "@/data/profile-look";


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
      <main key={viewerId} className="mx-auto w-full max-w-7xl flex-1 px-4 pt-8 pb-20 sm:px-8 lg:px-16 lg:pt-12">
        <button type="button" onClick={() => router.back()} aria-label="Voltar" className={cn(buttonClasses("ghost", "sm"), "w-12")}>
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
                <VisitedTabs>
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

function VisitedHeader({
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
        cover ? "relative -mt-10 px-2 sm:-mt-16 sm:px-6" : "mt-8 lg:mt-12",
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
    {groupCount !== null ? <ProfileTrack look={user.look} className={cn("mt-6", cover && "sm:ml-6")} /> : null}
    </>
  );
}

/** Abas do perfil visitado (teste do redesign): Agora e Conquistas (prévia). [DECIDIR] aba Charts com o chart completo da pessoa. */
function VisitedTabs({ children }: { children: ReactNode }) {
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
        {tab === "agora" ? children : <AchievementWall />}
      </div>
    </div>
  );
}

/** Uma coluna do top 5: o #1 em destaque com a capa e os #2 a #5 em lista. */
function TopFiveColumn({ category, entries, accent }: { category: Category; entries: TopListEntry[]; accent: AccentOption }) {
  const [first, ...rest] = entries;
  return (
    <article aria-label={`Top ${CATEGORY_LABEL[category]}`} className="relative">
      <span
        className="absolute -top-3 -left-3 z-10 rounded-t-lg rounded-br-lg px-3 py-1.5 text-label2 font-bold"
        style={{ backgroundColor: accent.hex, color: accent.onAccent }}
      >
        {`Top ${CATEGORY_LABEL[category]}`}
      </span>
      <div className="relative overflow-hidden rounded-md">
        <CoverImage src={first?.item.imageUrl} alt={first?.item.name ?? "Sem item nesta semana"} category={category} className="w-full" />
        {first ? (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/50 to-transparent px-4 pt-12 pb-3">
            <p className="text-body1 leading-tight font-extrabold">
              <span className="block">#1</span>
              <span title={first.item.name} className="line-clamp-2 break-words">
                {first.item.name}
              </span>
            </p>
            {first.item.artistName ? <p className="truncate text-label2 text-fg/90">{first.item.artistName}</p> : null}
          </div>
        ) : null}
      </div>
      {first ? (
        <ol className="mt-1">
          {rest.map((e) => (
            <li key={e.item.id} className="flex items-center gap-3 border-b border-white/10 py-2.5">
              <span className="w-8 shrink-0 text-body1 font-extrabold">#{e.position}</span>
              <span className="min-w-0 flex-1">
                <span title={e.item.name} className="block truncate text-label1 font-bold">
                  {e.item.name}
                </span>
                {e.item.artistName ? <span className="block truncate text-xs text-fg-muted">{e.item.artistName}</span> : null}
              </span>
              <span className="flex shrink-0 flex-col items-center">
                <span className="font-mono text-label1 font-bold tabular-nums">{formatNumber(e.plays)}</span>
                <span className="text-xs font-bold tracking-wide text-fg-muted uppercase">Plays</span>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-3 text-label2 text-fg-muted">Nada nesta categoria na semana.</p>
      )}
    </article>
  );
}

function VisitedSidebar({
  shared,
  match,
  friend,
  myGroups,
  target,
}: {
  shared: Group[];
  match: MatchView | null;
  friend: FriendStatus;
  myGroups: Group[];
  target: User;
}) {
  const name = target.displayName;
  return (
    <aside aria-label={`Você e ${name}`} className="mt-12 flex flex-col items-center gap-10 text-center lg:mt-0">
      <LatestAchievements className="w-full" />

      <section className="w-full">
        <h2 className="text-body3 font-bold">Seus grupos em comum</h2>
        {shared.length > 0 ? (
          // Teste do redesign: botões em duas colunas; com número ímpar, o último ocupa as duas.
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {shared.map((g, i) => (
              <li key={g.id} className={cn(shared.length % 2 === 1 && i === shared.length - 1 && "col-span-2")}>
                <Link
                  href={`/grupo/${g.slug}`}
                  title={g.name}
                  className="block truncate rounded-full border border-fg-muted/60 px-3 py-2 text-label2 font-bold transition-colors hover:border-fg hover:bg-white/5"
                >
                  {g.name}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-label2 text-fg-muted">Nenhum grupo em comum.</p>
        )}
        <InviteToGroup groups={myGroups} target={target} isFriend={friend === "friends"} />
      </section>

      <section className="w-full">
        <h2 className="text-body3 font-bold">Match com você</h2>
        {match ? (
          <>
            <p className="mt-1 text-[4.5rem] leading-none font-extrabold text-secondary-50">
              {match.percent}
              <span className="text-[2rem] text-secondary-500">%</span>
            </p>
            <p className="mt-2 inline-block rounded-full border border-secondary-500 px-3 py-0.5 text-xs font-semibold text-secondary-500">
              {matchLabel(match.percent)}
            </p>
            <p className="mt-2 text-xs text-fg-muted">Semana de {formatWeekRange(match.week.start, match.week.end)}</p>
          </>
        ) : (
          <p className="mt-2 text-label2 text-fg-muted">Sem semana com dados de vocês dois.</p>
        )}
        <Button size="sm" className="mt-4 w-full" disabled title={friend === "friends" ? "Comparar com amigo (em breve)" : "Comparar (em breve)"}>
          Comparar com amigo
        </Button>
      </section>
    </aside>
  );
}

function VisitedLoading() {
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
