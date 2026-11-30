"use client";

import { useState } from "react";
import { BookOpen } from "lucide-react";
import { CoverImage } from "@/components/ui/CoverImage";
import { EmptyState } from "@/components/ui/EmptyState";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SearchField } from "@/components/ui/TextField";
import { CATEGORY_OPTIONS } from "@/data/categories";
import { ALMANAC_RECORDS, readAlmanac } from "@/data/almanac";
import type { AlmanacRecordId } from "@/domain/almanac";
import type { Category, Group } from "@/domain/types";
import { cn } from "@/lib/cn";

/** Quantas linhas o ranking mostra (a busca procura em todas). */
const MAX_ROWS = 50;

/**
 * Almanaque (decidido em 29/11/2026): recordes na lateral esquerda, ranking do recorde
 * escolhido à direita, só com o número. Um seletor de categoria; no All Kill fica desativado.
 */
export function AlmanacTab({ group }: { group: Group }) {
  const [category, setCategory] = useState<Category>("artist");
  const [recordId, setRecordId] = useState<AlmanacRecordId>(ALMANAC_RECORDS[0].id);
  const [query, setQuery] = useState("");
  const record = ALMANAC_RECORDS.find((r) => r.id === recordId) ?? ALMANAC_RECORDS[0];
  const result = readAlmanac(group, record.id, category);
  const q = query.trim().toLowerCase();

  const rows =
    result.status === "ok"
      ? result.rows
          .map((row, i) => ({ ...row, rank: i + 1 }))
          .filter((r) => !q || r.item.name.toLowerCase().includes(q) || (r.item.artistName ?? "").toLowerCase().includes(q))
          .slice(0, MAX_ROWS)
      : [];

  return (
    <section aria-labelledby="almanaque-titulo">
      <div className="flex flex-wrap items-center gap-3">
        <BookOpen aria-hidden size={28} className="text-primary-200" />
        <h2 id="almanaque-titulo" className="text-h3">
          Almanaque
        </h2>
      </div>
      <p className="mt-2 text-body3 text-fg/90">Os recordes do grupo em todas as semanas fechadas.</p>

      <div className="mt-6">
        <SegmentedControl
          label="Categoria"
          size="sm"
          options={CATEGORY_OPTIONS}
          value={category}
          onChange={setCategory}
          disabled={record.allCategories}
        />
        {record.allCategories ? <p className="mt-2 text-xs text-fg-muted">O All Kill junta as três categorias.</p> : null}
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <nav aria-label="Recordes" className="min-w-0">
          <ul className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
            {ALMANAC_RECORDS.map((r) => {
              const on = r.id === record.id;
              return (
                <li key={r.id} className="shrink-0">
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => setRecordId(r.id)}
                    className={cn(
                      "w-full rounded-xl border px-4 py-3 text-left text-label1 font-bold whitespace-nowrap transition-colors",
                      on ? "border-secondary-500 bg-secondary-500/10 text-secondary-500" : "border-white/15 hover:border-fg-muted",
                    )}
                  >
                    {r.title}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="rounded-card bg-[#14002b] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-display text-h4 font-extrabold">{record.title}</h3>
              <p className="mt-1 text-xs text-fg-muted">{record.measures}</p>
            </div>
            {result.status === "ok" && result.rows.length > 0 ? (
              <SearchField label="Procurar no ranking" placeholder="Procurar no ranking…" value={query} onChange={(e) => setQuery(e.target.value)} className="w-full sm:w-64" />
            ) : null}
          </div>

          {result.status === "no-history" ? (
            <EmptyState className="mt-6" icon={<BookOpen size={36} />} title="Ainda sem recordes" description="Os recordes aparecem depois da primeira semana fechada do grupo." />
          ) : result.rows.length === 0 ? (
            <EmptyState
              className="mt-6"
              icon={<BookOpen size={36} />}
              title="Nenhum recorde ainda"
              description={record.allCategories ? "Nenhuma semana teve o mesmo artista em #1 nas três categorias." : "Nenhum item tem este recorde ainda."}
            />
          ) : (
            <>
              <ol className="mt-3">
                {rows.map((row) => (
                  <li key={row.item.id} className="grid grid-cols-[2rem_2.75rem_1fr_auto] items-center gap-3 border-b border-white/10 py-2.5 last:border-b-0">
                    <span className="text-center text-body1 font-extrabold">{row.rank}</span>
                    <CoverImage src={row.item.imageUrl} alt="" category={row.item.category} className="size-11 rounded-lg" />
                    <span className="min-w-0">
                      <span className="block truncate text-label1 font-bold">{row.item.name}</span>
                      {row.item.artistName ? <span className="block truncate text-xs text-fg-muted">{row.item.artistName}</span> : null}
                    </span>
                    <span className="text-right">
                      <span className="block font-mono text-h4 leading-none font-bold text-move-new">{row.value}</span>
                      <span className="text-xs font-bold tracking-wide text-fg-muted uppercase">{record.unit}</span>
                    </span>
                  </li>
                ))}
              </ol>
              {q && rows.length === 0 ? <p className="mt-3 text-label2 text-fg-muted">Nada com esse nome neste ranking.</p> : null}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
