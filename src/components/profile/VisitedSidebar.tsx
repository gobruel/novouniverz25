"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import { type MatchView, type TopListEntry } from "@/data/social";
import { matchLabel, type FriendStatus } from "@/domain/social-rules";
import type { Category, Group, User } from "@/domain/types";
import { cn } from "@/lib/cn";
import { formatNumber, formatWeekRange } from "@/lib/format";
import { CATEGORY_LABEL } from "@/data/categories";
import { InviteToGroup } from "./InviteToGroup";
import { CompareDialog } from "./CompareDialog";
import { LatestAchievements } from "@/components/group/Achievements";
import { type AccentOption } from "@/data/profile-look";

/** O #1 da semana numa categoria: capa, nome e plays (sem os #2 a #5). */
export function TopFiveColumn({ category, entries, accent }: { category: Category; entries: TopListEntry[]; accent: AccentOption }) {
  const [first] = entries;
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
        <p className="mt-2 font-mono text-label2 text-fg-muted">{formatNumber(first.plays)} plays</p>
      ) : (
        <p className="mt-3 text-label2 text-fg-muted">Nada nesta categoria na semana.</p>
      )}
    </article>
  );
}

export function VisitedSidebar({
  shared,
  match,
  friend,
  myGroups,
  target,
  viewerId,
}: {
  shared: Group[];
  match: MatchView | null;
  friend: FriendStatus;
  myGroups: Group[];
  target: User;
  viewerId: string | null;
}) {
  const name = target.displayName;
  const [comparing, setComparing] = useState(false);
  return (
    <aside aria-label={`Você e ${name}`} className="mt-12 flex flex-col items-center gap-10 text-center lg:mt-0">
      <LatestAchievements userId={target.id} className="w-full" />

      <section className="w-full">
        <h2 className="text-body3 font-bold">Seus grupos em comum</h2>
        {shared.length > 0 ? (
          // Botões em duas colunas; com número ímpar, o último ocupa as duas.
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
        {viewerId && match ? (
          <>
            <Button size="sm" className="mt-4 w-full" onClick={() => setComparing(true)}>
              {friend === "friends" ? "Comparar com amigo" : "Comparar"}
            </Button>
            <CompareDialog open={comparing} onClose={() => setComparing(false)} viewerId={viewerId} target={target} />
          </>
        ) : null}
      </section>
    </aside>
  );
}
