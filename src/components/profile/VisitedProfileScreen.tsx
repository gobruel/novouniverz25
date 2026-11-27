"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowLeft, Lock, Music2, SearchX } from "lucide-react";
import { GroupSwitcher } from "@/components/dashboard/GroupSwitcher";
import { SimulationBar } from "@/components/dashboard/SimulationBar";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { UserMenu } from "@/components/layout/UserMenu";
import { Avatar } from "@/components/ui/Avatar";
import { Button, buttonClasses } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Spinner";
import { Stat } from "@/components/ui/Stat";
import { Tag } from "@/components/ui/Tag";
import { getCurrentUserId, getPrimaryGroupId, getUser, listGroupsForUser } from "@/data/repository";
import { readVisitedProfile, type MatchView, type TopListEntry } from "@/data/social";
import { useMockDbReady } from "@/data/use-mock-db";
import { matchLabel, type FriendStatus } from "@/domain/social-rules";
import type { Category, Group, User } from "@/domain/types";
import { cn } from "@/lib/cn";
import { formatLongDate, formatNumber, formatWeekRange } from "@/lib/format";
import { setPrimaryGroup } from "@/services/session";
import { isHandleResolved, lookupHandle } from "@/data/remote-store";
import { isSupabaseMode } from "@/lib/supabase";
import { FriendButton } from "./FriendButton";
import { InviteToGroup } from "./InviteToGroup";

const CATEGORIES: Category[] = ["artist", "track", "album"];
const TOP_LABEL: Record<Category, string> = { artist: "Top Artista", track: "Top Música", album: "Top Álbum" };

/**
 * Perfil visitado (perfil de usuário - visitado.jpeg + mapa-de-telas › Perfil visitado).
 * Completo para quem divide um grupo ativo ou é amigo; os demais veem só nome, @ e o botão de amizade.
 * Também abre sem login (decidido em 27/11/2026): o visitante vê a mesma prévia e o convite para criar conta.
 */
export function VisitedProfileScreen({ handle }: { handle: string }) {
  const ready = useMockDbReady();
  const router = useRouter();
  // "" = visitante sem login (só no modo Supabase; no simulado sempre há alguém).
  const viewerId = ready ? getCurrentUserId() : null;
  const visitor = viewerId === "";
  // Modo Supabase: quem não aparece nas leituras da pessoa é buscado pelo @ (prévia pública).
  const resolved = !isSupabaseMode || (ready && isHandleResolved(handle));
  const result = ready && viewerId !== null && resolved ? readVisitedProfile(viewerId, handle) : null;

  useEffect(() => {
    if (isSupabaseMode && ready) void lookupHandle(handle);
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
      <SimulationBar key={`sim-${viewerId}`} />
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
              weekPlays={result.status === "ok" ? result.summary.weekPlays : null}
              groupCount={result.status === "ok" ? result.summary.groupCount : null}
            />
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
            ) : result.status === "restricted" ? (
              <EmptyState
                className="mt-12"
                icon={<Lock size={36} />}
                title="Perfil visível para amigos"
                description={`Só quem divide um grupo com ${result.user.displayName} ou é amigo vê os charts e o Match.`}
              />
            ) : (
              <div className="mt-12 lg:mt-16 lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_17rem]">
                <section aria-labelledby="top5-titulo">
                  <h2 id="top5-titulo" className="sr-only">
                    Top 5{result.top.week ? `, ${formatWeekRange(result.top.week.start, result.top.week.end)}` : ""}
                  </h2>
                  {result.hasHistory && result.top.week ? (
                    <>
                      <ul className="grid gap-10 sm:grid-cols-3 sm:gap-5">
                        {CATEGORIES.map((c) => (
                          <li key={c}>
                            <TopFiveColumn category={c} entries={result.top.lists[c]} />
                          </li>
                        ))}
                      </ul>
                      <p className="mt-6 font-mono text-label2 text-fg-muted">
                        Semana de {formatWeekRange(result.top.week.start, result.top.week.end)}
                      </p>
                    </>
                  ) : (
                    <EmptyState
                      icon={<Music2 size={36} />}
                      title="Poxa, nenhum dado ainda"
                      description={`${result.user.displayName} ainda não tem nenhuma semana fechada.`}
                    />
                  )}
                </section>
                <VisitedSidebar
                  shared={result.shared}
                  match={result.match}
                  friend={result.friend}
                  name={result.user.displayName}
                  myGroups={myGroups}
                  targetId={result.user.id}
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
  weekPlays,
  groupCount,
}: {
  user: User;
  viewerId: string;
  friend: FriendStatus;
  friendshipId?: string;
  weekPlays: number | null;
  groupCount: number | null;
}) {
  return (
    <section aria-labelledby="visitado-titulo" className="mt-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-8 lg:mt-12">
      <div className="flex min-w-0 flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-7">
        <Avatar person={user} size="lg" className="size-20 shrink-0 text-2xl ring-0 sm:size-32 sm:text-4xl" />
        <div className="min-w-0">
          {user.memberSince && groupCount !== null ? <p className="font-mono text-label2 text-fg/90">Membro desde {formatLongDate(user.memberSince)}</p> : null}
          <h1
            id="visitado-titulo"
            title={user.displayName}
            className="mt-1 line-clamp-2 font-display text-[2rem] leading-[1.05] font-extrabold break-words sm:text-[3rem] lg:text-[4rem]"
          >
            {user.displayName}
          </h1>
          <p title={`@${user.handle}`} className="mt-1 truncate text-body1 text-fg/80">
            @{user.handle}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-10 gap-y-6">
        {groupCount !== null ? (
          <div className="flex items-start gap-8 sm:gap-10">
            <Stat layout="label-first" size="lg" label="Plays/Semana" value={weekPlays === null ? "–" : formatNumber(weekPlays)} />
            <Stat layout="label-first" size="lg" label="Grupos" value={groupCount} />
          </div>
        ) : null}
        {viewerId ? (
          <FriendButton targetId={user.id} viewerId={viewerId} friend={friend} friendshipId={friendshipId} name={user.displayName} />
        ) : null}
      </div>
    </section>
  );
}

/** Uma coluna do top 5: o #1 em destaque com a capa e os #2 a #5 em lista. */
function TopFiveColumn({ category, entries }: { category: Category; entries: TopListEntry[] }) {
  const [first, ...rest] = entries;
  return (
    <article aria-label={TOP_LABEL[category]} className="relative">
      <span className="absolute -top-3 -left-3 z-10 rounded-t-lg rounded-br-lg bg-primary-500 px-3 py-1.5 text-label2 font-bold">
        {TOP_LABEL[category]}
      </span>
      <div className="relative overflow-hidden rounded-md">
        <CoverImage src={first?.item.imageUrl} alt={first?.item.name ?? "Sem item nesta semana"} category={category} className="w-full" />
        {first ? (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/50 to-transparent px-4 pt-12 pb-3">
            <p className="font-display text-body1 leading-tight font-extrabold">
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
              <span className="w-8 shrink-0 font-display text-body1 font-extrabold">#{e.position}</span>
              <span className="min-w-0 flex-1">
                <span title={e.item.name} className="block truncate text-label1 font-bold">
                  {e.item.name}
                </span>
                {e.item.artistName ? <span className="block truncate text-[11px] text-fg-muted">{e.item.artistName}</span> : null}
              </span>
              <span className="flex shrink-0 flex-col items-center">
                <span className="font-mono text-label1 font-bold tabular-nums">{formatNumber(e.plays)}</span>
                <span className="text-[9px] font-bold tracking-wide text-fg-muted uppercase">Plays</span>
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
  name,
  myGroups,
  targetId,
}: {
  shared: Group[];
  match: MatchView | null;
  friend: FriendStatus;
  name: string;
  myGroups: Group[];
  targetId: string;
}) {
  return (
    <aside aria-label={`Você e ${name}`} className="mt-12 flex flex-col items-center gap-10 text-center lg:mt-0">
      <section className="w-full rounded-card border border-dashed border-primary-700/70 p-5">
        <div className="flex items-center justify-center gap-2">
          <h2 className="text-body3 font-bold text-fg/80">Últimas conquistas</h2>
          <Tag tone="neutral" className="px-2 py-0.5 text-[10px]">
            Em breve
          </Tag>
        </div>
      </section>

      <section className="w-full">
        <h2 className="text-body3 font-bold">Seus grupos em comum</h2>
        {shared.length > 0 ? (
          <ul className="mt-2 flex flex-col gap-1">
            {shared.map((g) => (
              <li key={g.id}>
                <Link href={`/grupo/${g.slug}`} title={g.name} className="block truncate font-display text-body1 font-extrabold hover:text-secondary-500">
                  {g.name}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-label2 text-fg-muted">Nenhum grupo em comum.</p>
        )}
        <InviteToGroup groups={myGroups} targetId={targetId} name={name} />
      </section>

      <section className="w-full">
        <h2 className="text-body3 font-bold">Match com você</h2>
        {match ? (
          <>
            <p className="mt-1 font-display text-[4.5rem] leading-none font-extrabold text-secondary-50">
              {match.percent}
              <span className="text-[2rem] text-secondary-500">%</span>
            </p>
            <p className="mt-2 inline-block rounded-full border border-secondary-500 px-3 py-0.5 text-[11px] font-semibold text-secondary-500">
              {matchLabel(match.percent)}
            </p>
            <p className="mt-2 text-[11px] text-fg-muted">Semana de {formatWeekRange(match.week.start, match.week.end)}</p>
          </>
        ) : (
          <p className="mt-2 text-label2 text-fg-muted">Sem semana com dados de vocês dois.</p>
        )}
        <Button size="sm" className="mt-4" disabled title={friend === "friends" ? "Comparar com amigo (em breve)" : "Comparar (em breve)"}>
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
