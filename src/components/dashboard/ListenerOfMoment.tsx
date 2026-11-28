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
 * Redesign: vira um card com a foto (que abre o perfil), uma frase e uma barra
 * com a fatia da semana, no lugar dos três números soltos.
 */
export function ListenerOfMomentBlock({ group, week }: { group: Group; week: Week }) {
  const status = useWeekRankings(group, week.id);
  const moment = status === "ready" ? listenerOfMoment(group, week) : null;

  return (
    <section aria-labelledby="ouvinte-momento-titulo" className="rounded-card border border-border bg-surface p-5">
      <h2 id="ouvinte-momento-titulo" className="text-label1 font-semibold text-fg-muted">
        Ouvinte do momento
      </h2>
      {status === "loading" ? (
        <div aria-busy="true" className="mt-4 flex items-center gap-4">
          <Skeleton className="size-14 rounded-full" />
          <Skeleton className="h-10 flex-1" />
        </div>
      ) : !moment ? (
        <p className="mt-3 text-label2 text-fg-muted">
          {status === "error" ? "Não deu para carregar agora." : "Ninguém tem dados nesta semana."}
        </p>
      ) : (
        <>
          <Link href={profileHref(moment.user)} className="group mt-4 flex items-center gap-3.5">
            <Avatar person={moment.user} size="lg" className="ring-2 ring-secondary-500 ring-offset-2 ring-offset-surface" />
            <span className="min-w-0">
              <span className="block truncate text-body2 group-hover:text-primary-300">{moment.user.displayName}</span>
              <span className="block truncate text-label2 text-fg-subtle">@{moment.user.handle}</span>
            </span>
          </Link>
          <p className="mt-4 text-body3 text-fg-muted">
            Mais ouvido: <b title={moment.artist.name} className="font-semibold text-fg">{moment.artist.name}</b>, com{" "}
            <b className="font-mono font-semibold text-fg tabular-nums">{formatNumber(moment.artistPlays)}</b> plays.
          </p>
          <div className="mt-3">
            <div className="flex items-baseline justify-between text-label2 text-fg-subtle">
              <span>Fatia da semana</span>
              <span className="font-mono font-semibold text-secondary-500 tabular-nums">{moment.share}%</span>
            </div>
            <span aria-hidden className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-surface-raised">
              <span className="block h-full rounded-full bg-secondary-500" style={{ width: `${Math.max(4, moment.share)}%` }} />
            </span>
          </div>
        </>
      )}
    </section>
  );
}
