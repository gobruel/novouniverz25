"use client";

import { type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CoverImage } from "@/components/ui/CoverImage";
import { IconButton } from "@/components/ui/IconButton";
import { readAllKillWeeks, type AllKillWeekRow, type AlmanacWeekLink } from "@/data/almanac";
import type { MusicItem } from "@/domain/types";

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-end gap-2 text-label2">
      <IconButton label="Página anterior" icon={<ChevronLeft size={18} />} disabled={page === 0} onClick={() => onPage(page - 1)} />
      <label className="flex items-center gap-1.5 font-mono">
        <span>Página</span>
        {/* Digitar a página e Enter (ou sair do campo) vai direto para ela. */}
        <input
          key={page}
          type="number"
          inputMode="numeric"
          min={1}
          max={pages}
          defaultValue={page + 1}
          aria-label={`Ir para a página (1 a ${pages})`}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          onBlur={(e) => {
            const n = Math.round(Number(e.currentTarget.value));
            if (Number.isFinite(n) && n >= 1 && n <= pages && n - 1 !== page) onPage(n - 1);
            else e.currentTarget.value = String(page + 1);
          }}
          className="w-14 rounded-lg border border-fg-muted/40 bg-segment px-2 py-1 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
        <span>de {pages}</span>
      </label>
      <IconButton label="Próxima página" icon={<ChevronRight size={18} />} disabled={page >= pages - 1} onClick={() => onPage(page + 1)} />
    </div>
  );
}

function ItemCell({ item, hideArtist = false }: { item: MusicItem; hideArtist?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <CoverImage src={item.imageUrl} alt="" category={item.category} className="size-10 shrink-0 rounded-lg" />
      <span className="min-w-0">
        <span className="block truncate text-label1 font-bold">{item.name}</span>
        {item.artistName && !hideArtist ? <span className="block truncate text-xs text-fg-muted">{item.artistName}</span> : null}
      </span>
    </div>
  );
}

/** All Kill por semana: a semana e o artista, a música e o álbum que ficaram em #1. */
export function AllKillTable({ rows, weekLink }: { rows: AllKillWeekRow[]; weekLink: (w: AlmanacWeekLink) => ReactNode }) {
  return (
    <table className="mt-3 w-full table-fixed border-collapse text-left">
      <thead className="text-xs font-bold tracking-wide text-fg-muted uppercase">
        <tr className="border-b border-white/15">
          <th scope="col" className="w-16 py-2 text-center">
            Semana
          </th>
          <th scope="col" className="py-2 pl-3">
            Artista
          </th>
          <th scope="col" className="hidden py-2 pl-3 md:table-cell">
            Música
          </th>
          <th scope="col" className="hidden py-2 pl-3 md:table-cell">
            Álbum
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.week.weekId} className="border-b border-white/10 last:border-b-0">
            <td className="py-2.5 text-center text-label1 font-bold">{weekLink(r.week)}</td>
            <td className="py-2.5 pl-3">
              <ItemCell item={r.artist} />
              <p className="mt-1 truncate text-xs text-fg-muted md:hidden">
                {r.track.name} · {r.album.name}
              </p>
            </td>
            <td className="hidden py-2.5 pl-3 md:table-cell">
              <ItemCell item={r.track} hideArtist />
            </td>
            <td className="hidden py-2.5 pl-3 md:table-cell">
              <ItemCell item={r.album} hideArtist />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export type KillSort = "antigas" | "recentes" | "artista";

export const KILL_SORT_LABEL: Record<KillSort, string> = { antigas: "Primeira semana", recentes: "Semana mais recente", artista: "Artista (A–Z)" };

/** All Kill por semana: da primeira semana (padrão), da mais recente ou pelo nome do artista. */
export function sortKills<T extends ReturnType<typeof readAllKillWeeks>>(result: T, sort: KillSort): T {
  if (result.status !== "ok" || sort === "antigas") return result;
  const rows = [...result.rows];
  if (sort === "recentes") rows.reverse();
  else rows.sort((a, b) => a.artist.name.localeCompare(b.artist.name, "pt-BR") || a.week.number - b.week.number);
  return { ...result, rows };
}
