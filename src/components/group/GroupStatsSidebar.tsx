"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Spinner";
import { ExportShareCard, type SharePreview } from "./ExportShare";
import { GENRES_SHOWN, genreLabel } from "@/data/genres";
import { itemsGenreMix, useWeekRankings, weekGenreMix, weekGroupMatch, weekTopListeners } from "@/data/group-stats";
import { getUser } from "@/data/repository";
import { profileHref } from "@/data/social";
import type { GroupMatch } from "@/domain/group-stats";
import { extremePairs, matchLabel } from "@/domain/social-rules";
import { CommonByCategory } from "@/components/profile/CompareDialog";
import { cn } from "@/lib/cn";
import type { Category, Group, MusicItem } from "@/domain/types";
import { formatNumber } from "@/lib/format";

/**
 * Coluna ao lado do ranking (grupo.jpeg): Mix de gêneros, Match do grupo e
 * Maiores ouvintes da semana mostrada; Exportar e Compartilhar (visual em teste). Só no
 * desktop (mapa-de-telas › Chart).
 */
export function GroupStatsSidebar({
  group,
  weekIds,
  category,
  specialItems,
  sharePreview,
}: {
  group: Group;
  /** A semana mostrada, ou todas as semanas do chart especial. */
  weekIds: string[];
  category: Category;
  /** Chart especial: itens do ranking (para o Mix de gêneros); os números somam as semanas do período. */
  specialItems?: MusicItem[];
  /** Chart especial: o que Exportar e Compartilhar usam. */
  sharePreview?: SharePreview | null;
}) {
  const status = useWeekRankings(group, weekIds);
  if (weekIds.length === 0) return null;
  const when = specialItems ? "do período" : "da semana";
  const data = specialItems ? itemsGenreMix(specialItems) : weekGenreMix(group, weekIds[0], category);
  return (
    <aside aria-label={`Estatísticas ${when}`} className="hidden flex-col gap-8 lg:flex lg:flex-1">
      <GenreMixBlock data={data} />
      {status === "loading" ? (
        <div aria-busy="true" className="flex flex-col gap-4">
          <span className="sr-only">Carregando o Match e os maiores ouvintes…</span>
          <Skeleton className="h-44 w-full rounded-card" />
          <Skeleton className="h-36 w-full rounded-card" />
        </div>
      ) : status === "error" ? (
        <p role="alert" className="text-label2 text-fg-muted">
          Não deu para carregar o Match e os maiores ouvintes {specialItems ? "deste período" : "desta semana"}. Recarregue a página.
        </p>
      ) : (
        <>
          <MatchBlock group={group} weekIds={weekIds} />
          <ListenersBlock group={group} weekIds={weekIds} when={when} />
        </>
      )}
      {/* Acompanha a rolagem (protótipo, 09/12/2026); a coluna toda é mais alta que a tela. */}
      <div className="sticky top-6">
        <ExportShareCard group={group} preview={sharePreview} />
      </div>
    </aside>
  );
}

/** Mix de gêneros: os 5 maiores (GENRES_SHOWN) entre os itens do chart da semana (a categoria aberta). */
function GenreMixBlock({ data }: { data: ReturnType<typeof itemsGenreMix> | null }) {
  const top = data?.mix.slice(0, GENRES_SHOWN) ?? [];
  const max = top[0]?.count ?? 0;
  return (
    <section aria-labelledby="mix-titulo">
      <h3 id="mix-titulo" className="text-body3 font-bold">
        Mix de gêneros
      </h3>
      {top.length === 0 ? (
        <p className="mt-2 text-label2 text-fg-muted">Os gêneros aparecem quando os artistas desta semana forem identificados.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-1.5">
          {top.map((g) => (
            <li key={g.genre} className="grid grid-cols-[5.5rem_1fr_1.75rem] items-center gap-2 text-label2">
              <span className="truncate text-right">{genreLabel(g.genre)}</span>
              <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-white/85">
                <span className="block h-full rounded-full bg-primary-500" style={{ width: `${Math.max(6, (g.count / max) * 100)}%` }} />
              </span>
              <span className="font-mono font-bold tabular-nums">
                {g.count}
                <span className="sr-only"> {g.count === 1 ? "item" : "itens"}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {data && data.unknown > 0 && top.length > 0 ? (
        <p className="mt-2 text-xs text-fg-muted">
          {data.unknown} {data.unknown === 1 ? "item ainda sem gênero" : "itens ainda sem gênero"}.
        </p>
      ) : null}
    </section>
  );
}

function MatchBlock({ group, weekIds }: { group: Group; weekIds: string[] }) {
  const match = weekGroupMatch(group, weekIds);
  const [open, setOpen] = useState(false);
  return (
    <section aria-labelledby="match-grupo-titulo" className="rounded-card bg-primary-950/80 p-5 text-center">
      <h3 id="match-grupo-titulo" className="text-left text-body3 font-bold">
        Match do grupo
      </h3>
      {match ? (
        <>
          <p className="mt-1 text-[4.5rem] leading-none font-extrabold text-secondary-500">
            {match.percent}
            <span className="text-[2rem]">%</span>
          </p>
          <p className="mt-2 inline-block rounded-full border border-secondary-500 px-3 py-0.5 text-xs font-semibold text-secondary-500">
            {matchLabel(match.percent)}
          </p>
          <Button size="sm" className="mt-4 w-full" onClick={() => setOpen(true)}>
            Ver comparação completa
          </Button>
          <MatchDialog open={open} match={match} onClose={() => setOpen(false)} />
        </>
      ) : (
        <p className="mt-2 text-left text-label2 text-fg-muted">Precisa de pelo menos 2 membros com dados nesta semana.</p>
      )}
    </section>
  );
}

/** "Ver comparação completa": 3 pares mais e 3 menos parecidos (com "Ver todos") e o que todos ouviram. */
function MatchDialog({ open, match, onClose }: { open: boolean; match: GroupMatch; onClose: () => void }) {
  const [all, setAll] = useState(false);
  const { top, bottom } = extremePairs(match.pairs);
  const sorted = [...match.pairs].sort((x, y) => y.percent - x.percent);
  return (
    <Modal open={open} onClose={onClose} title={`Match do grupo: ${match.percent}%`}>
      <p className="text-body3 text-fg-muted">
        Média dos {match.pairs.length} pares entre os {match.members.length} membros com dados nesta semana.
      </p>
      {all ? (
        <PairList title="Todos os pares" pairs={sorted} scroll />
      ) : (
        <>
          <PairList title="Mais parecidos" pairs={top} />
          {bottom.length ? <PairList title="Menos parecidos" pairs={bottom} /> : null}
        </>
      )}
      {match.pairs.length > top.length + bottom.length ? (
        <Button size="sm" variant="secondary" className="mt-3" onClick={() => setAll((v) => !v)}>
          {all ? "Ver menos" : `Ver todos (${match.pairs.length})`}
        </Button>
      ) : null}
      <h3 className="mt-6 text-body3 font-bold">O que todos ouviram</h3>
      <div className="mt-2">
        <CommonByCategory common={match.common} empty="Nada em comum entre todos." />
      </div>
    </Modal>
  );
}

function PairList({ title, pairs, scroll = false }: { title: string; pairs: GroupMatch["pairs"]; scroll?: boolean }) {
  const name = (id: string) => getUser(id)?.displayName ?? "Usuário removido";
  return (
    <>
      <h3 className="mt-4 text-xs font-semibold tracking-wide text-fg-muted uppercase">{title}</h3>
      <ul className={cn("mt-1 flex flex-col divide-y divide-white/10", scroll && "max-h-72 overflow-y-auto")}>
        {pairs.map((p) => {
          const a = getUser(p.a);
          const b = getUser(p.b);
          return (
            <li key={`${p.a}-${p.b}`} className="flex items-center gap-3 py-2.5">
              <span className="flex shrink-0">
                {a ? <Avatar person={a} size="sm" /> : null}
                {b ? <Avatar person={b} size="sm" className="-ml-2" /> : null}
              </span>
              <span className="min-w-0 flex-1 truncate text-body3">
                {name(p.a)} e {name(p.b)}
              </span>
              <span className="text-right">
                <span className="block font-mono text-body3 font-bold">{p.percent}%</span>
                <span className="block text-xs text-fg-muted">{matchLabel(p.percent)}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function ListenersBlock({ group, weekIds, when }: { group: Group; weekIds: string[]; when: string }) {
  const list = weekTopListeners(group, weekIds);
  return (
    <section aria-labelledby="ouvintes-titulo">
      <h3 id="ouvintes-titulo" className="text-body3 font-bold">
        Maiores ouvintes {when}
      </h3>
      {list.length === 0 ? (
        <p className="mt-2 text-label2 text-fg-muted">Ninguém tem dados {when === "da semana" ? "nesta semana" : "neste período"}.</p>
      ) : (
        <ol className="mt-3 flex flex-col gap-3">
          {list.map((l, i) => (
            <li key={l.user.id} className="flex items-center gap-3">
              <span className="w-4 shrink-0 text-body1 font-extrabold">{i + 1}</span>
              <Avatar person={l.user} size="md" />
              <span className="min-w-0 flex-1">
                <Link href={profileHref(l.user)} className="block truncate text-body3 font-bold hover:text-secondary-500">
                  {l.user.displayName}
                </Link>
                <span className="block truncate text-xs text-fg-muted">@{l.user.handle}</span>
              </span>
              <span className="flex shrink-0 flex-col items-end">
                <span className="font-mono text-body3 font-bold tabular-nums">{formatNumber(l.plays)}</span>
                <span className="text-xs font-bold tracking-wide text-fg-muted uppercase">Plays</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
