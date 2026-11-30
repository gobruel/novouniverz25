"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { BookOpen, ChevronLeft, ChevronRight } from "lucide-react";
import { CoverImage } from "@/components/ui/CoverImage";
import { EmptyState } from "@/components/ui/EmptyState";
import { IconButton } from "@/components/ui/IconButton";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SearchField } from "@/components/ui/TextField";
import { CATEGORY_OPTIONS } from "@/data/categories";
import { ALMANAC_RECORDS, readAlmanac, type AlmanacViewRow } from "@/data/almanac";
import type { AlmanacRecordId } from "@/domain/almanac";
import type { Category, Group } from "@/domain/types";
import { cn } from "@/lib/cn";
import { CATEGORY_PARAM } from "./group-url";

/** Linhas por página (25, pedido em 29/11/2026). */
const PAGE_SIZE = 25;
/** Semanas com link por linha; o resto vira "+N". */
const MAX_WEEK_LINKS = 3;

/**
 * Almanaque (decidido em 29/11/2026): recordes na lateral esquerda, ranking em tabela à
 * direita, 25 por página. Um seletor de categoria (desativado no All Kill); nas estreias,
 * também a posição de estreia. As semanas do recorde abrem o chart daquela semana.
 */
export function AlmanacTab({ group }: { group: Group }) {
  const [category, setCategory] = useState<Category>("artist");
  const [recordId, setRecordId] = useState<AlmanacRecordId>(ALMANAC_RECORDS[0].id);
  const [debutPosition, setDebutPosition] = useState(0);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const record = ALMANAC_RECORDS.find((r) => r.id === recordId) ?? ALMANAC_RECORDS[0];
  const result = readAlmanac(group, record.id, category, debutPosition);
  const q = query.trim().toLowerCase();
  const weekCategory: Category = record.allCategories ? "artist" : category;

  const filtered =
    result.status === "ok"
      ? result.rows.filter((r) => !q || r.item.name.toLowerCase().includes(q) || (r.item.artistName ?? "").toLowerCase().includes(q))
      : [];
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const rows = filtered.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);

  /** Troca de filtro volta para a primeira página. */
  const reset =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(0);
    };

  const weekLinks = (row: AlmanacViewRow): ReactNode => {
    if (row.detail) return row.detail;
    const links = row.weeks.map((w) => (
      <Link
        key={w.weekId}
        href={`/grupo/${group.slug}?categoria=${CATEGORY_PARAM[weekCategory]}&semana=${w.weekId}`}
        className="font-mono text-secondary-500 underline-offset-2 hover:underline"
        title="Abrir o chart desta semana"
      >
        {w.label}
      </Link>
    ));
    if (row.range && links.length === 2) return <>{links[0]} → {links[1]}</>;
    // Muitas semanas: as 3 primeiras com link e "+N" (as outras no título).
    const rest = row.weeks.slice(MAX_WEEK_LINKS);
    return (
      <>
        {links.slice(0, MAX_WEEK_LINKS).map((l, i) => (
          <span key={i}>
            {i > 0 ? " · " : null}
            {l}
          </span>
        ))}
        {rest.length > 0 ? <span title={rest.map((w) => w.label).join(", ")}> · +{rest.length}</span> : null}
      </>
    );
  };

  return (
    <section aria-labelledby="almanaque-titulo">
      <div className="flex flex-wrap items-center gap-3">
        <BookOpen aria-hidden size={28} className="text-primary-200" />
        <h2 id="almanaque-titulo" className="text-h3">
          Almanaque
        </h2>
      </div>
      <p className="mt-2 text-body3 text-fg/90">Os recordes do grupo em todas as semanas fechadas.</p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <SegmentedControl label="Categoria" size="sm" options={CATEGORY_OPTIONS} value={category} onChange={reset(setCategory)} disabled={record.allCategories} />
        {record.id === "estreias" ? (
          <label className="flex items-center gap-2 text-label2">
            Estreou em
            <select
              value={debutPosition}
              onChange={(e) => reset(setDebutPosition)(Number(e.target.value))}
              className="rounded-full border border-fg-muted/40 bg-[#10002a] px-3 py-1.5 font-mono"
            >
              <option value={0}>Todas</option>
              {Array.from({ length: group.chartSize }, (_, i) => i + 1).map((p) => (
                <option key={p} value={p}>
                  #{p}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      {record.allCategories ? <p className="mt-2 text-xs text-fg-muted">O All Kill junta as três categorias.</p> : null}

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
                    onClick={() => reset(setRecordId)(r.id)}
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

        <div className="min-w-0 rounded-card bg-[#14002b] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-display text-h4 font-extrabold">{record.title}</h3>
              <p className="mt-1 text-xs text-fg-muted">{record.measures}</p>
            </div>
            {result.status === "ok" && result.rows.length > 0 ? (
              <SearchField label="Procurar no ranking" placeholder="Procurar no ranking…" value={query} onChange={(e) => reset(setQuery)(e.target.value)} className="w-full sm:w-64" />
            ) : null}
          </div>

          {result.status === "no-history" ? (
            <EmptyState className="mt-6" icon={<BookOpen size={36} />} title="Ainda sem recordes" description="Os recordes aparecem depois da primeira semana fechada do grupo." />
          ) : result.rows.length === 0 ? (
            <EmptyState
              className="mt-6"
              icon={<BookOpen size={36} />}
              title="Nenhum recorde ainda"
              description={
                record.allCategories
                  ? "Nenhuma semana teve o mesmo artista em #1 nas três categorias."
                  : record.id === "reinado"
                    ? "Ninguém ficou 2 semanas seguidas em #1."
                    : record.id === "estreias"
                      ? debutPosition === 0 ? "Nenhuma estreia ainda." : `Nada estreou em #${debutPosition}.`
                      : "Nenhum item tem este recorde ainda."
              }
            />
          ) : (
            <>
              <table className="mt-3 w-full table-fixed border-collapse text-left">
                <thead className="text-xs font-bold tracking-wide text-fg-muted uppercase">
                  <tr className="border-b border-white/15">
                    <th scope="col" className="w-8 py-2 text-center">
                      #
                    </th>
                    <th scope="col" className="py-2 pl-3">
                      {CATEGORY_OPTIONS.find((o) => o.value === weekCategory)?.label}
                    </th>
                    {record.id === "estreias" ? (
                      <th scope="col" className="w-16 py-2 text-center">
                        Posição
                      </th>
                    ) : null}
                    <th scope="col" className="hidden w-48 py-2 sm:table-cell">
                      {record.detailLabel}
                    </th>
                    <th scope="col" className="w-20 py-2 text-right">
                      {record.valueLabel}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.item.id} className="border-b border-white/10 last:border-b-0">
                      <td className="py-2.5 text-center text-body1 font-extrabold">{row.rank}</td>
                      <td className="py-2.5 pl-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <CoverImage src={row.item.imageUrl} alt="" category={row.item.category} className="size-10 shrink-0 rounded-lg" />
                          <span className="min-w-0">
                            <span className="block truncate text-label1 font-bold">{row.item.name}</span>
                            {row.item.artistName ? <span className="block truncate text-xs text-fg-muted">{row.item.artistName}</span> : null}
                            <span className="block truncate text-xs text-fg-muted sm:hidden">{weekLinks(row)}</span>
                          </span>
                        </div>
                      </td>
                      {record.id === "estreias" ? <td className="py-2.5 text-center font-mono text-label1 font-bold">#{row.position}</td> : null}
                      <td className="hidden py-2.5 text-label2 text-fg-muted sm:table-cell">{weekLinks(row)}</td>
                      <td className="py-2.5 text-right font-mono text-h4 font-bold text-move-new">{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {q && rows.length === 0 ? <p className="mt-3 text-label2 text-fg-muted">Nada com esse nome neste ranking.</p> : null}
              {pages > 1 ? (
                <div className="mt-4 flex items-center justify-end gap-2 text-label2">
                  <IconButton label="Página anterior" icon={<ChevronLeft size={18} />} disabled={current === 0} onClick={() => setPage(current - 1)} />
                  <span className="font-mono">
                    Página {current + 1} de {pages}
                  </span>
                  <IconButton label="Próxima página" icon={<ChevronRight size={18} />} disabled={current >= pages - 1} onClick={() => setPage(current + 1)} />
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
