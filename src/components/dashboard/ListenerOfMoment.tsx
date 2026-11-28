"use client";

import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Skeleton } from "@/components/ui/Spinner";
import { listenerOfMoment, useWeekRankings } from "@/data/group-stats";
import { profileHref } from "@/data/social";
import type { Group, Week } from "@/domain/types";
import { formatNumber } from "@/lib/format";

/**
 * Ouvinte do momento (dashboard.jpeg): o #1 dos Maiores ouvintes da semana do
 * resumo, com o artista mais ouvido dele, os plays desse artista e quanto ele
 * pesou na semana da pessoa (decidido em 28/11/2026, no lugar das "horas ouvidas").
 */
export function ListenerOfMomentBlock({ group, week }: { group: Group; week: Week }) {
  const status = useWeekRankings(group, week.id);
  const moment = status === "ready" ? listenerOfMoment(group, week) : null;

  return (
    <section aria-labelledby="ouvinte-momento-titulo">
      <h2 id="ouvinte-momento-titulo" className="text-label1 font-bold tracking-wide">
        Ouvinte do momento
      </h2>
      {status === "loading" ? (
        <div aria-busy="true" className="mt-4 flex items-center gap-4">
          <Skeleton className="size-16 rounded-full" />
          <Skeleton className="h-10 flex-1" />
        </div>
      ) : !moment ? (
        <p className="mt-3 text-label2 text-fg-muted">
          {status === "error" ? "Não deu para carregar agora." : "Ninguém tem dados nesta semana."}
        </p>
      ) : (
        <>
          <Link href={profileHref(moment.user)} className="group mt-4 flex items-center gap-4">
            <Avatar person={moment.user} size="lg" className="ring-2 ring-primary-500 ring-offset-2 ring-offset-bg" />
            <span className="min-w-0">
              <span className="block truncate text-body2 group-hover:text-secondary-500">{moment.user.displayName}</span>
              <span className="block truncate text-label2 text-fg-muted">@{moment.user.handle}</span>
            </span>
          </Link>
          <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="flex min-w-0 flex-col">
              <dt className="order-2 text-[10px] font-bold tracking-wide text-fg-muted uppercase">Mais ouvido</dt>
              <dd title={moment.artist.name} className="truncate font-mono text-label2 font-bold">
                {moment.artist.name}
              </dd>
            </div>
            <div className="flex flex-col">
              <dt className="order-2 text-[10px] font-bold tracking-wide text-fg-muted uppercase">Plays</dt>
              <dd className="font-mono text-label2 font-bold tabular-nums">{formatNumber(moment.artistPlays)}</dd>
            </div>
            <div className="flex flex-col">
              <dt className="order-2 text-[10px] font-bold tracking-wide text-fg-muted uppercase">Da semana</dt>
              <dd className="font-mono text-label2 font-bold tabular-nums">{moment.share}%</dd>
            </div>
          </dl>
        </>
      )}
    </section>
  );
}
