"use client";

import { useState } from "react";
import { MessagesSquare } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Spinner";
import { activityText } from "@/data/feed-texts";
import { loadMorePosts, useGroupActivity, useGroupFeed, type ActivityEvent } from "@/data/feed";
import { getUser } from "@/data/repository";
import { isAdmin } from "@/domain/group-rules";
import { timeAgo } from "@/domain/notification-rules";
import type { Group } from "@/domain/types";
import { weekFromFriday } from "@/domain/week-calendar";
import { cn } from "@/lib/cn";
import { formatWeekRange } from "@/lib/format";
import { useNow } from "@/lib/use-now";
import { PostComposer } from "./PostComposer";
import { PostCard } from "./PostCard";

/**
 * Aba Feed (grupo - feed.jpeg): posts dos membros, mais novos primeiro, e a
 * coluna de atividade ao lado (no celular, depois dos posts). Só membros ativos.
 */
export function FeedTab({ group, userId }: { group: Group; userId: string }) {
  const feed = useGroupFeed(group.id);
  const now = useNow(60_000);
  const viewer = getUser(userId);
  const viewerIsAdmin = isAdmin(group, userId);
  const [loadingMore, setLoadingMore] = useState(false);

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16 xl:grid-cols-[minmax(0,1fr)_26rem]">
      <section aria-label="Posts do grupo" className="flex flex-col gap-8">
        {viewer ? <PostComposer group={group} viewer={viewer} /> : null}
        {feed.status === "loading" ? (
          <div aria-busy="true" className="flex flex-col gap-10">
            <span className="sr-only">Carregando os posts…</span>
            {[0, 1].map((i) => (
              <div key={i} className="flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="size-11 rounded-full" />
                  <Skeleton className="h-5 w-48" />
                </div>
                <Skeleton className="h-6 w-3/4" />
              </div>
            ))}
          </div>
        ) : feed.status === "error" ? (
          <div role="alert" className="flex flex-wrap items-center gap-3 text-body3 text-fg-muted">
            Não deu para carregar o Feed.
            <Button size="sm" variant="ghost" onClick={feed.retry}>
              Tentar de novo
            </Button>
          </div>
        ) : feed.data.posts.length === 0 ? (
          <EmptyState icon={<MessagesSquare size={36} />} title="Nada no Feed ainda" description="Escreva o primeiro post: comente o chart, chame alguém com @ ou mande uma música." />
        ) : (
          <>
            <ul className="flex flex-col divide-y divide-white/10 border-t border-white/10">
              {feed.data.posts.map((p) => (
                <li key={p.id} className="py-6">
                  <PostCard post={p} group={group} viewerId={userId} viewerIsAdmin={viewerIsAdmin} now={now} />
                </li>
              ))}
            </ul>
            {feed.data.hasMore ? (
              <Button
                variant="ghost"
                className="self-start"
                loading={loadingMore}
                onClick={async () => {
                  setLoadingMore(true);
                  await loadMorePosts(group.id).catch(() => null);
                  setLoadingMore(false);
                }}
              >
                Carregar mais
              </Button>
            ) : null}
          </>
        )}
      </section>
      <ActivityColumn groupId={group.id} now={now} />
    </div>
  );
}

const TAG_TONE: Record<ActivityEvent["kind"], string> = {
  "item-comment": "border-secondary-500 text-secondary-200",
  "member-joined": "border-primary-500 text-primary-200",
  "member-left": "border-fg-muted/60 text-fg-muted",
  "chart-closed": "border-[#c06fd0] text-[#e3b5ec]",
};

/** Coluna de atividade (automática): entrou, saiu, chart fechado e comentário em item. */
function ActivityColumn({ groupId, now }: { groupId: string; now: Date | null }) {
  const state = useGroupActivity(groupId);
  return (
    <aside aria-labelledby="atividade-titulo" className="mt-16 lg:mt-0">
      <h2 id="atividade-titulo" className="text-label2 font-bold tracking-[0.2em] text-fg-muted uppercase">
        Atividade
      </h2>
      {state.status === "loading" ? (
        <div aria-busy="true" className="mt-5 flex flex-col gap-5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="size-11 rounded-full" />
              <Skeleton className="h-10 flex-1" />
            </div>
          ))}
        </div>
      ) : state.status === "error" ? (
        <div role="alert" className="mt-5 flex flex-wrap items-center gap-3 text-label1 text-fg-muted">
          Não deu para carregar a atividade.
          <Button size="sm" variant="ghost" onClick={state.retry}>
            Tentar de novo
          </Button>
        </div>
      ) : state.data.length === 0 ? (
        <p className="mt-5 text-label1 text-fg-muted">Ainda não aconteceu nada por aqui. Entradas, saídas, comentários e charts fechados aparecem aqui.</p>
      ) : (
        <ul className="mt-5 flex flex-col gap-5">
          {state.data.map((e) => {
            const t = activityText(e);
            const week = e.kind === "chart-closed" && e.week ? weekFromFriday(e.week) : null;
            return (
              <li key={e.id} className="flex items-center gap-4">
                {e.actor ? (
                  <Avatar person={e.actor} size="md" />
                ) : (
                  <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-500/20 text-lg">
                    📊
                  </span>
                )}
                <div className="min-w-0">
                  <p className="flex items-center gap-2">
                    <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-semibold", TAG_TONE[e.kind])}>{t.tag}</span>
                    <span className="text-[11px] text-fg-muted">{now ? timeAgo(e.createdAt, now) : ""}</span>
                  </p>
                  <p className="mt-1 text-body3 font-extrabold break-words">{t.title}</p>
                  {t.detail || week ? (
                    <p className="text-label2 break-words text-fg/90">{t.detail ?? (week ? `Semana de ${formatWeekRange(week.start, week.end)}` : "")}</p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
