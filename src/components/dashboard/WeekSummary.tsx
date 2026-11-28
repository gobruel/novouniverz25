"use client";

import { useState } from "react";
import { BarChart3, CalendarClock, Disc3, Hourglass, Mic2, Music } from "lucide-react";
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
import { activeMembers, canStartGroup, localDay, nextFullWeekStart } from "@/domain/group-rules";
import type { Category, Group } from "@/domain/types";
import { formatDayLong, formatNumber, formatWeekRange } from "@/lib/format";
import { ListenerOfMomentBlock } from "./ListenerOfMoment";
import { StartGroupDialog } from "./StartGroupDialog";
import { TopItemCard } from "./TopItemCard";

const categoryIcon: Record<Category, typeof Mic2> = { artist: Mic2, track: Music, album: Disc3 };
const categoryName: Record<Category, string> = { artist: "artistas", track: "músicas", album: "álbuns" };

/** Resumo da semana do grupo selecionado (dashboard.jpeg, bloco superior). */
export function WeekSummary({ group, userId }: { group: Group; userId: string }) {
  const [startOpen, setStartOpen] = useState(false);
  const [justStarted, setJustStarted] = useState(false);
  const summary = getLatestGroupSummary(group);
  const members = listActiveMembers(group);
  const isDraft = group.status === "draft";
  const adminName = getUser(activeMembers(group).find((m) => m.role === "admin")?.userId ?? "")?.displayName;
  // Frase de gênero (decidido em 28/11/2026): o gênero #1 dos artistas e quanto a fatia dele mudou desde a semana anterior.
  const shift = summary ? weekGenreShift(group, summary.week) : null;

  return (
    <section aria-labelledby="resumo-titulo" className="grid gap-10 lg:grid-cols-[1fr_20rem] lg:gap-12">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <Tag size="lg">Resumo</Tag>
          {isDraft ? <Tag tone="warning">Rascunho</Tag> : null}
          {summary ? (
            <span className="text-body3 text-fg-muted">
              {formatWeekRange(summary.week.start, summary.week.end)}
            </span>
          ) : null}
          <AvatarStack people={members} size="sm" max={6} label={`${members.length} membros`} />
        </div>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0">
            <h1 id="resumo-titulo" title={group.name} className="line-clamp-2 font-display text-[1.75rem] leading-tight font-extrabold break-words sm:text-[2.5rem]">
              {group.name}
            </h1>
            {group.tagline ? <p className="mt-1 text-body3 text-fg-muted sm:text-base">{group.tagline}</p> : null}
          </div>
          <Link href={groupHref(group.slug)} className={buttonClasses("primary", "md")}>
            <BarChart3 aria-hidden size={18} />
            Ver chart completo
          </Link>
        </div>

        {justStarted ? (
          <Alert tone="success" className="mt-6">
            Grupo iniciado! As semanas fechadas agora estão congeladas.
          </Alert>
        ) : null}

        {isDraft ? (
          <div className="mt-6 flex flex-col gap-4 rounded-xl border border-warning-500/40 bg-warning-500/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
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

        {summary ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            {CATEGORIES.map((c) => (
              <TopItemCard key={c} category={c} item={summary.top[c]?.item ?? null} href={groupHref(group.slug, c)} />
            ))}
          </div>
        ) : (
          <NoChartYet group={group} />
        )}
        {summary?.provisional ? (
          <p className="mt-4 text-label2 text-fg-muted">
            Semana #{summary.weekNumber} · chart provisório, a partir de dados fictícios.
          </p>
        ) : null}
      </div>

      {summary ? (
        <aside aria-label="Números da semana" className="flex flex-col gap-4 lg:pt-14">
          <p className="rounded-card border border-border bg-surface px-5 py-4 text-body3 text-fg-muted">
            {shift ? (
              <>
                Vocês ouviram{" "}
                {shift.delta !== null && shift.delta > 0 ? <b className="text-secondary-500">+{shift.delta}%</b> : null} mais{" "}
                <b>{genreLabel(shift.genre)}</b>, descobriram{" "}
              </>
            ) : (
              "Vocês descobriram "
            )}
            <b className="text-primary-300">
              {summary.debuts.artist} {summary.debuts.artist === 1 ? "artista novo" : "artistas novos"}
            </b> e bateram{" "}
            <b className="text-info-500">{formatNumber(summary.totalPlays)} plays</b> no total.
          </p>
          <div className="rounded-card border border-border bg-surface p-5">
            <h2 className="text-label1 font-semibold text-fg-muted">Novas entradas</h2>
            <ul className="mt-3 grid grid-cols-3 gap-2">
              {CATEGORIES.map((c) => {
                const Icon = categoryIcon[c];
                return (
                  <li key={c} className="flex flex-col items-center gap-1 rounded-xl bg-surface-strong py-3">
                    <Icon aria-hidden size={20} className="text-primary-300" strokeWidth={1.5} />
                    <span className="font-mono text-h4 font-semibold">{summary.debuts[c]}</span>
                    <span className="text-label2 text-fg-subtle">{categoryName[c]}</span>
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
  );
}

/** Grupo sem nenhuma semana fechada com chart ("Poxa, nenhum dado"). Também usado na tela de Grupo. */
export function NoChartYet({ group, className = "mt-10" }: { group: Group; className?: string }) {
  const today = localDay(new Date());
  const future = group.startDate > today;
  const firstClose = future ? null : nextFullWeekStart(new Date());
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
