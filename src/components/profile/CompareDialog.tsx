"use client";

import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Spinner";
import { CATEGORIES, CATEGORY_COLOR, CATEGORY_LABEL } from "@/data/categories";
import { getItem } from "@/data/repository";
import { compareWith, useCompareData } from "@/data/social";
import { matchLabel } from "@/domain/social-rules";
import type { Category, User } from "@/domain/types";
import { cn } from "@/lib/cn";
import { formatWeekRange } from "@/lib/format";

/** Lista de itens com a cor da categoria (decidido em 29/11/2026: cor na informação, não no número). */
export function CommonByCategory({ common, empty }: { common: Record<Category, string[]>; empty: string }) {
  return (
    <div className="flex flex-col gap-3">
      {CATEGORIES.map((c) => (
        <div key={c}>
          <p className={cn("flex items-center gap-2 text-xs font-semibold tracking-wide uppercase", CATEGORY_COLOR[c].text)}>
            <span aria-hidden className={cn("size-2 rounded-full", CATEGORY_COLOR[c].dot)} />
            {CATEGORY_LABEL[c]}
          </p>
          {common[c].length ? (
            <p className="mt-0.5 text-body3">
              {common[c]
                .slice(0, 8)
                .map((id) => getItem(id)?.name)
                .filter(Boolean)
                .join(", ")}
              {common[c].length > 8 ? ` e mais ${common[c].length - 8}` : ""}
            </p>
          ) : (
            <p className="mt-0.5 text-label2 text-fg-muted">{empty}</p>
          )}
        </div>
      ))}
    </div>
  );
}

/** Comparar com um amigo: Match nas últimas 5 semanas e o que vocês têm em comum. */
export function CompareDialog({ open, onClose, viewerId, target }: { open: boolean; onClose: () => void; viewerId: string; target: User }) {
  const status = useCompareData(viewerId, target.id, open);
  const data = status === "ready" ? compareWith(viewerId, target.id) : null;
  return (
    <Modal open={open} onClose={onClose} title={`Você e ${target.displayName}`}>
      {status === "error" ? (
        <p role="alert" className="text-label2 text-error-500">
          Não deu para carregar a comparação. Tente de novo.
        </p>
      ) : !data ? (
        <div className="flex flex-col gap-3" aria-busy>
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : (
        <>
          <h3 className="text-body3 font-bold">Match nas últimas {data.history.length} semanas</h3>
          <ol className="mt-3 flex h-36 items-end gap-2" aria-label="Match por semana">
            {data.history.map((h) => (
              <li key={h.week.id} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="font-mono text-xs font-bold">{h.percent === null ? "–" : `${h.percent}%`}</span>
                <span
                  aria-hidden
                  className={cn("w-full rounded-t-md", h.percent === null ? "bg-white/10" : "bg-secondary-500")}
                  style={{ height: `${Math.max(h.percent ?? 0, 4)}%` }}
                />
                <span className="text-center text-[0.75rem] leading-tight text-fg-muted">{formatWeekRange(h.week.start, h.week.end)}</span>
                <span className="sr-only">{h.percent === null ? "sem dados de um de vocês" : matchLabel(h.percent)}</span>
              </li>
            ))}
          </ol>
          <h3 className="mt-6 text-body3 font-bold">Em comum na semana mais recente</h3>
          <div className="mt-2">
            {data.common ? (
              <CommonByCategory common={data.common} empty="Nada em comum." />
            ) : (
              <p className="text-label2 text-fg-muted">Sem semana com dados de vocês dois.</p>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}
