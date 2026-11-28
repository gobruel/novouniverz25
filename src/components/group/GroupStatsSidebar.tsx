"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Spinner";
import { Tag } from "@/components/ui/Tag";
import { CATEGORY_LABEL } from "@/data/categories";
import { GENRES_SHOWN, genreLabel } from "@/data/genres";
import { useWeekRankings, weekGenreMix, weekGroupMatch, weekTopListeners } from "@/data/group-stats";
import { getItem, getUser } from "@/data/repository";
import { profileHref } from "@/data/social";
import type { GroupMatch } from "@/domain/group-stats";
import { matchLabel } from "@/domain/social-rules";
import type { Category, Group } from "@/domain/types";
import { formatNumber } from "@/lib/format";

/**
 * Coluna ao lado do ranking (grupo.jpeg): Mix de gêneros, Match do grupo e
 * Maiores ouvintes da semana mostrada; Exportar continua "Em breve". Só no
 * desktop (mapa-de-telas › Chart).
 */
export function GroupStatsSidebar({ group, weekId, category }: { group: Group; weekId: string | null; category: Category }) {
  const status = useWeekRankings(group, weekId);
  if (!weekId) return null;
  return (
    <aside aria-label="Estatísticas da semana" className="hidden flex-col gap-8 lg:flex">
      <GenreMixBlock group={group} weekId={weekId} category={category} />
      {status === "loading" ? (
        <div aria-busy="true" className="flex flex-col gap-4">
          <span className="sr-only">Carregando o Match e os maiores ouvintes…</span>
          <Skeleton className="h-44 w-full rounded-card" />
          <Skeleton className="h-36 w-full rounded-card" />
        </div>
      ) : status === "error" ? (
        <p role="alert" className="text-label2 text-fg-muted">
          Não deu para carregar o Match e os maiores ouvintes desta semana. Recarregue a página.
        </p>
      ) : (
        <>
          <MatchBlock group={group} weekId={weekId} />
          <ListenersBlock group={group} weekId={weekId} />
        </>
      )}
      <section className="rounded-card border border-dashed border-primary-700/70 p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-body3 font-bold text-fg/80">Exportar e compartilhar</h3>
          <Tag tone="neutral" className="shrink-0 px-2 py-0.5 text-[10px]">
            Em breve
          </Tag>
        </div>
      </section>
    </aside>
  );
}

/** Mix de gêneros: os 5 maiores (GENRES_SHOWN) entre os itens do chart da semana (a categoria aberta). */
function GenreMixBlock({ group, weekId, category }: { group: Group; weekId: string; category: Category }) {
  const data = weekGenreMix(group, weekId, category);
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
        <p className="mt-2 text-[11px] text-fg-muted">
          {data.unknown} {data.unknown === 1 ? "item ainda sem gênero" : "itens ainda sem gênero"}.
        </p>
      ) : null}
    </section>
  );
}

function MatchBlock({ group, weekId }: { group: Group; weekId: string }) {
  const match = weekGroupMatch(group, weekId);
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
          <p className="mt-2 inline-block rounded-full border border-secondary-500 px-3 py-0.5 text-[11px] font-semibold text-secondary-500">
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

/** "Ver comparação completa": o Match de cada par e o que todos ouviram. */
function MatchDialog({ open, match, onClose }: { open: boolean; match: GroupMatch; onClose: () => void }) {
  const name = (id: string) => getUser(id)?.displayName ?? "Usuário removido";
  return (
    <Modal open={open} onClose={onClose} title={`Match do grupo: ${match.percent}%`}>
      <p className="text-body3 text-fg-muted">
        Média dos {match.pairs.length} pares entre os {match.members.length} membros com dados nesta semana.
      </p>
      <ul className="mt-4 flex max-h-72 flex-col divide-y divide-white/10 overflow-y-auto">
        {match.pairs.map((p) => {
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
                <span className="block text-[10px] text-fg-muted">{matchLabel(p.percent)}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <h3 className="mt-6 text-body3 font-bold">O que todos ouviram</h3>
      <div className="mt-2 flex flex-col gap-3">
        {(["artist", "track", "album"] as Category[]).map((c) => (
          <div key={c}>
            <p className="text-[11px] font-semibold tracking-wide text-fg-muted uppercase">{CATEGORY_LABEL[c]}</p>
            {match.common[c].length ? (
              <p className="text-body3">
                {match.common[c]
                  .slice(0, 10)
                  .map((id) => getItem(id)?.name)
                  .filter(Boolean)
                  .join(", ")}
                {match.common[c].length > 10 ? ` e mais ${match.common[c].length - 10}` : ""}
              </p>
            ) : (
              <p className="text-label2 text-fg-muted">Nada em comum entre todos.</p>
            )}
          </div>
        ))}
      </div>
    </Modal>
  );
}

function ListenersBlock({ group, weekId }: { group: Group; weekId: string }) {
  const list = weekTopListeners(group, weekId);
  return (
    <section aria-labelledby="ouvintes-titulo">
      <h3 id="ouvintes-titulo" className="text-body3 font-bold">
        Maiores ouvintes da semana
      </h3>
      {list.length === 0 ? (
        <p className="mt-2 text-label2 text-fg-muted">Ninguém tem dados nesta semana.</p>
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
                <span className="block truncate text-[11px] text-fg-muted">@{l.user.handle}</span>
              </span>
              <span className="flex shrink-0 flex-col items-end">
                <span className="font-mono text-body3 font-bold tabular-nums">{formatNumber(l.plays)}</span>
                <span className="text-[9px] font-bold tracking-wide text-fg-muted uppercase">Plays</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
