"use client";

import { useState } from "react";
import { ShareImageDialog, groupSharePreview } from "@/components/group/ExportShare";
import { BarChart3, CalendarClock, Disc3, Hourglass, Mic2, Music, Share2 } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { AvatarStack } from "@/components/ui/Avatar";
import Link from "next/link";
import { groupHref } from "@/components/group/group-url";
import { Button, buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Tag } from "@/components/ui/Tag";
import { CATEGORIES, getLatestGroupSummary } from "@/data/group-summary";
import { genreLabel } from "@/data/genres";
import { weekGenreShift } from "@/data/group-stats";
import { getUser, listActiveMembers, listWeeksForGroup } from "@/data/repository";
import { activeMembers, canStartGroup, nextFullWeekStart, startsInFuture } from "@/domain/group-rules";
import type { Category, Group } from "@/domain/types";
import { formatDayLong, formatNumber, formatWeekRange } from "@/lib/format";
import { ChartError, EmptyNewerWeeksNotice } from "@/components/group/ChartStates";
import { Skeleton } from "@/components/ui/Spinner";
import { retryGroupCharts, useGroupCharts } from "@/data/use-history";
import { ListenerOfMomentBlock } from "./ListenerOfMoment";
import { StartGroupDialog } from "./StartGroupDialog";
import { TopItemCard } from "./TopItemCard";

const categoryIcon: Record<Category, typeof Mic2> = { artist: Mic2, track: Music, album: Disc3 };
const categoryName: Record<Category, string> = { artist: "artistas", track: "músicas", album: "álbuns" };

/** Resumo da semana do grupo selecionado (dashboard.jpeg, bloco superior). */
export function WeekSummary({ group, userId }: { group: Group; userId: string }) {
  const [startOpen, setStartOpen] = useState(false);
  const [justStarted, setJustStarted] = useState(false);
  // Rascunho: o chart é calculado com o histórico de todos os membros, que chega depois da primeira tela.
  const charts = useGroupCharts([group]);
  const summary = charts === "ready" ? getLatestGroupSummary(group) : null;
  const members = listActiveMembers(group);
  const isDraft = group.status === "draft";
  const adminName = getUser(activeMembers(group).find((m) => m.role === "admin")?.userId ?? "")?.displayName;
  // Frase de gênero (decidido em 28/11/2026): o gênero #1 dos artistas e quanto a fatia dele mudou desde a semana anterior.
  const shift = summary ? weekGenreShift(group, summary.week) : null;
  const [shareOpen, setShareOpen] = useState(false);

  return (
    <>
    <ShareImageDialog preview={groupSharePreview(group)} open={shareOpen} onClose={() => setShareOpen(false)} />
    <section aria-labelledby="resumo-titulo" className="grid gap-10 lg:grid-cols-[1fr_20rem] lg:gap-12">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Tag size="lg">Resumo</Tag>
          {isDraft ? <Tag tone="warning">Rascunho</Tag> : null}
          {summary ? (
            <span className="font-mono text-body3 text-fg/90">
              {formatWeekRange(summary.week.start, summary.week.end)}
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            title="Compartilhar"
            aria-label="Compartilhar o chart da semana"
            className="inline-flex size-10 items-center justify-center rounded-full border border-secondary-500 text-secondary-500 hover:bg-secondary-500/15"
          >
            <Share2 aria-hidden size={16} />
          </button>
          <AvatarStack people={members} size="md" max={6} label={`${members.length} membros`} />
        </div>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0">
            <h1 id="resumo-titulo" title={group.name} className="line-clamp-2 text-h2 break-words sm:text-[3.25rem] sm:leading-tight">
              <Link href={groupHref(group.slug)} className="rounded-sm hover:text-secondary-500 focus-visible:outline-2 focus-visible:outline-secondary-500">
                {group.name}
              </Link>
            </h1>
            {group.tagline ? <p className="mt-1 text-base text-fg-muted sm:text-lg">{group.tagline}</p> : null}
          </div>
          {/* No celular, "Ver chart completo" desce para depois dos itens (pedido em 02/12/2026). */}
          <div className="hidden sm:block">
            <Link href={groupHref(group.slug)} className={buttonClasses("primary", "lg")}>
              <BarChart3 aria-hidden size={20} />
              Ver chart completo
            </Link>
          </div>
        </div>
        {summary ? <EmptyNewerWeeksNotice weeks={listWeeksForGroup(group)} shownIndex={summary.weekNumber - 1} className="mt-5" /> : null}

        {justStarted ? (
          <Alert tone="success" className="mt-6">
            Grupo iniciado! As semanas fechadas agora estão congeladas.
          </Alert>
        ) : null}

        {isDraft ? (
          <div className="mt-6 flex flex-col gap-4 rounded-xl border border-warning-500/50 bg-warning-950/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-body3 text-warning-200">
              <p className="font-bold text-warning-500">Grupo em rascunho</p>
              <p className="mt-1">
                As semanas ainda não são definitivas: cada entrada de membro recalcula o chart de rascunho.
                {canStartGroup(group, userId)
                  ? " Quando todo mundo tiver entrado, inicie o grupo."
                  : ` Aguardando ${adminName ?? "o administrador"} iniciar o grupo.`}
              </p>
            </div>
            {canStartGroup(group, userId) ? (
              <Button onClick={() => setStartOpen(true)} className="self-start sm:self-auto">
                Iniciar grupo
              </Button>
            ) : null}
          </div>
        ) : null}

        {/* Membro sem dados na semana: só não conta (0 pontos), sem aviso. */}

        {charts === "loading" ? (
          <div aria-busy className="mt-10 grid gap-6 sm:grid-cols-3">
            <span className="sr-only">Carregando o chart da semana…</span>
            {CATEGORIES.map((c) => (
              <Skeleton key={c} className="aspect-square w-full" />
            ))}
          </div>
        ) : charts === "error" ? (
          <div className="mt-10">
            <ChartError message="Ops. Estamos enfrentando um problema." onRetry={() => void retryGroupCharts([group]).catch(() => undefined)} />
          </div>
        ) : summary ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {CATEGORIES.map((c) => (
              <TopItemCard key={c} category={c} item={summary.top[c]?.item ?? null} href={groupHref(group.slug, c)} />
            ))}
          </div>
        ) : (
          <NoChartYet group={group} />
        )}
        <div className="mt-6 sm:hidden">
          <Link href={groupHref(group.slug)} className={`${buttonClasses("primary", "lg")} w-full`}>
            <BarChart3 aria-hidden size={20} />
            Ver chart completo
          </Link>
        </div>
        {summary?.provisional ? (
          <p className="mt-4 text-label2 text-fg-muted">
            Semana #{summary.weekNumber} · chart provisório, a partir de dados fictícios.
          </p>
        ) : null}
      </div>

      {charts === "loading" ? (
        <div aria-hidden className="hidden flex-col gap-10 lg:flex lg:pt-24">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-16 w-2/3" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : summary ? (
        <aside aria-label="Números da semana" className="flex flex-col gap-10 lg:pt-24">
          {/* Semana sem plays: a frase ficaria "0 artistas novos e 0 plays"; some. */}
          {summary.totalPlays > 0 ? (
          <p className="rounded-xl border border-primary-500/70 bg-primary-950/60 px-5 py-4 text-center text-body3">
            {shift ? (
              <>
                Vocês ouviram{" "}
                {shift.delta !== null && shift.delta > 0 ? <b className="text-secondary-500">+{shift.delta}%</b> : null} mais{" "}
                <b>{genreLabel(shift.genre)}</b>, descobriram{" "}
              </>
            ) : (
              "Vocês descobriram "
            )}
            <b className="text-primary-200">
              {summary.debuts.artist} {summary.debuts.artist === 1 ? "artista novo" : "artistas novos"}
            </b> e bateram{" "}
            <b className="text-info-500">{formatNumber(summary.totalPlays)} plays</b> no total.
          </p>
          ) : null}
          <div>
            <h2 className="text-label1 font-bold tracking-wide">Novas entradas</h2>
            <ul className="mt-4 flex flex-wrap gap-6">
              {CATEGORIES.map((c) => {
                const Icon = categoryIcon[c];
                return (
                  <li key={c} className="flex items-center gap-2">
                    <Icon aria-hidden size={24} className="text-primary-200" strokeWidth={1.5} />
                    <span className="font-mono text-h4 font-bold">{summary.debuts[c]}</span>
                    <span className="sr-only">{categoryName[c]}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <ListenerOfMomentBlock group={group} week={summary.week} />
        </aside>
      ) : null}

      <StartGroupDialog
        group={group}
        userId={userId}
        memberCount={members.length}
        open={startOpen}
        onClose={() => setStartOpen(false)}
        onStarted={() => {
          setStartOpen(false);
          setJustStarted(true);
        }}
      />
    </section>
    </>
  );
}

/** Grupo sem nenhuma semana fechada com chart ("Poxa, nenhum dado"). Também usado na tela de Grupo. */
export function NoChartYet({ group, className = "mt-10" }: { group: Group; className?: string }) {
  const now = new Date();
  const future = startsInFuture(group.startDate, now);
  const firstClose = future ? null : nextFullWeekStart(now);
  return (
    <EmptyState
      className={className}
      icon={future ? <CalendarClock size={36} /> : <Hourglass size={36} />}
      title="Poxa, nenhum dado ainda"
      description={
        future ? (
          <>O grupo começa em {formatDayLong(group.startDate)}. O primeiro chart sai quando essa semana fechar.</>
        ) : group.status === "draft" ? (
          <>Convide as pessoas: o chart de rascunho é montado com o histórico de quem entrar desde {formatDayLong(group.startDate)}.</>
        ) : listWeeksForGroup(group).length > 0 ? (
          <>O histórico dos membros desde {formatDayLong(group.startDate)} ainda está sendo processado.</>
        ) : (
          <>A primeira semana fecha em {formatDayLong(firstClose!)}, depois da sincronização de todos os membros.</>
        )
      }
    />
  );
}
