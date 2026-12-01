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
import { ALMANAC_RECORDS, readAlmanac, readAllKillWeeks, type AllKillWeekRow, type AlmanacViewRow, type AlmanacWeekLink } from "@/data/almanac";
import type { AlmanacRecordId } from "@/domain/almanac";
import type { Category, Group, MusicItem } from "@/domain/types";
import { cn } from "@/lib/cn";
import { CATEGORY_PARAM } from "./group-url";

/** Linhas por página (20, pedido em 01/12/2026). */
const PAGE_SIZE = 20;
/** Semanas com link por linha; o resto vira "+N". */
const MAX_WEEK_LINKS = 3;

/**
 * Almanaque (decidido em 29/11/2026): recordes na lateral esquerda, ranking em tabela à
 * direita, 20 por página. Um seletor de categoria (desativado no All Kill); nas estreias,
 * também a posição de estreia. As semanas do recorde abrem o chart daquela semana.
 */
export function AlmanacTab({ group }: { group: Group }) {
  const [category, setCategory] = useState<Category>("artist");
  const [recordId, setRecordId] = useState<AlmanacRecordId>(ALMANAC_RECORDS[0].id);
  const [debutPosition, setDebutPosition] = useState(0);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  // All Kill: por semana (padrão, da primeira à última) ou por artista (ranking).
  const [killView, setKillView] = useState<"semana" | "artista">("semana");
  const [killSort, setKillSort] = useState<KillSort>("antigas");
  const record = ALMANAC_RECORDS.find((r) => r.id === recordId) ?? ALMANAC_RECORDS[0];
  const byWeek = record.id === "all-kill" && killView === "semana";
  const result = readAlmanac(group, record.id, category, debutPosition);
  const kills = byWeek ? sortKills(readAllKillWeeks(group), killSort) : null;
  const killPages = kills?.status === "ok" ? Math.max(1, Math.ceil(kills.rows.length / PAGE_SIZE)) : 1;
  const killPage = Math.min(page, killPages - 1);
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

  // Sem o "S": o cabeçalho já diz que é semana. A data aparece ao passar o mouse.
  const weekLink = (w: AlmanacWeekLink, cat: Category = weekCategory) => (
    <Link
      key={w.weekId}
      href={`/grupo/${group.slug}?categoria=${CATEGORY_PARAM[cat]}&semana=${w.weekId}`}
      className="font-mono text-secondary-500 underline-offset-2 hover:underline"
      title={`Semana #${w.number}: ${w.date}. Abrir o chart`}
    >
      #{w.number}
    </Link>
  );

  const weekLinks = (row: AlmanacViewRow): ReactNode => {
    if (row.detail) return row.detail;
    const links = row.weeks.map((w) => weekLink(w));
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
        {rest.length > 0 ? <span title={rest.map((w) => `#${w.number} (${w.date})`).join(", ")}> · +{rest.length}</span> : null}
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

      <div className="mt-6 grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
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
            {result.status === "ok" && result.rows.length > 0 && !byWeek ? (
              <SearchField label="Procurar no ranking" placeholder="Procurar no ranking…" value={query} onChange={(e) => reset(setQuery)(e.target.value)} className="w-full sm:w-64" />
            ) : null}
          </div>

          {/* Seletores em cima da tabela (pedido em 01/12/2026). */}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {record.id === "all-kill" ? (
              <SegmentedControl
                label="Ver o All Kill"
                size="sm"
                options={[
                  { value: "semana" as const, label: "Por semana" },
                  { value: "artista" as const, label: "Por artista" },
                ]}
                value={killView}
                onChange={reset(setKillView)}
              />
            ) : null}
            {byWeek ? (
              <label className="flex items-center gap-2 text-label2">
                Ordenar
                <select
                  value={killSort}
                  onChange={(e) => reset(setKillSort)(e.target.value as KillSort)}
                  className="rounded-full border border-fg-muted/40 bg-[#10002a] px-3 py-1.5"
                >
                  {(Object.keys(KILL_SORT_LABEL) as KillSort[]).map((k) => (
                    <option key={k} value={k}>
                      {KILL_SORT_LABEL[k]}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            {record.id === "all-kill" ? null : (
              <SegmentedControl label="Categoria" size="sm" options={CATEGORY_OPTIONS} value={category} onChange={reset(setCategory)} />
            )}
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

          {kills ? (
            kills.status === "no-history" || kills.rows.length === 0 ? (
              <EmptyState
                className="mt-6"
                icon={<BookOpen size={36} />}
                title={kills.status === "no-history" ? "Ainda sem recordes" : "Nenhum All Kill ainda"}
                description={
                  kills.status === "no-history"
                    ? "Os recordes aparecem depois da primeira semana fechada do grupo."
                    : "Nenhuma semana teve o mesmo artista em #1 nas três categorias."
                }
              />
            ) : (
              <>
                <AllKillTable rows={kills.rows.slice(killPage * PAGE_SIZE, (killPage + 1) * PAGE_SIZE)} weekLink={(w) => weekLink(w, "artist")} />
                <Pager page={killPage} pages={killPages} onPage={setPage} />
              </>
            )
          ) : result.status === "no-history" ? (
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
                    {record.detailLabel ? (
                      <th scope="col" className="hidden w-48 py-2 sm:table-cell">
                        {record.detailLabel}
                      </th>
                    ) : null}
                    <th scope="col" className="w-20 py-2 text-right">
                      {record.valueLabel}
                    </th>

                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.item.id} className="border-b border-white/10 last:border-b-0">
                      <td className={cn("py-2.5 text-center font-extrabold tabular-nums", row.rank < 100 ? "text-body1" : row.rank < 1000 ? "text-label1" : "text-xs")}>{row.rank}</td>
                      <td className="py-2.5 pl-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <CoverImage src={row.item.imageUrl} alt="" category={row.item.category} className="size-10 shrink-0 rounded-lg" />
                          <span className="min-w-0">
                            <span className="block truncate text-label1 font-bold">{row.item.name}</span>
                            {row.item.artistName ? <span className="block truncate text-xs text-fg-muted">{row.item.artistName}</span> : null}
                            {record.detailLabel ? <span className="block truncate text-xs text-fg-muted sm:hidden">{weekLinks(row)}</span> : null}
                          </span>
                        </div>
                      </td>
                      {record.id === "estreias" ? <td className="py-2.5 text-center font-mono text-label1 font-bold">#{row.position}</td> : null}
                      {record.detailLabel ? <td className="hidden py-2.5 text-label2 text-fg-muted sm:table-cell">{weekLinks(row)}</td> : null}
                      <td className="py-2.5 text-right font-mono text-h4 font-bold text-move-new">{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {q && rows.length === 0 ? <p className="mt-3 text-label2 text-fg-muted">Nada com esse nome neste ranking.</p> : null}
              <Pager page={current} pages={pages} onPage={setPage} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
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
          className="w-14 rounded-lg border border-fg-muted/40 bg-[#10002a] px-2 py-1 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
        <span>de {pages}</span>
      </label>
      <IconButton label="Próxima página" icon={<ChevronRight size={18} />} disabled={page >= pages - 1} onClick={() => onPage(page + 1)} />
    </div>
  );
}

function ItemCell({ item }: { item: MusicItem }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <CoverImage src={item.imageUrl} alt="" category={item.category} className="size-10 shrink-0 rounded-lg" />
      <span className="min-w-0">
        <span className="block truncate text-label1 font-bold">{item.name}</span>
        {item.artistName ? <span className="block truncate text-xs text-fg-muted">{item.artistName}</span> : null}
      </span>
    </div>
  );
}

/** All Kill por semana: a semana e o artista, a música e o álbum que ficaram em #1. */
function AllKillTable({ rows, weekLink }: { rows: AllKillWeekRow[]; weekLink: (w: AlmanacWeekLink) => ReactNode }) {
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
              <ItemCell item={r.track} />
            </td>
            <td className="hidden py-2.5 pl-3 md:table-cell">
              <ItemCell item={r.album} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

type KillSort = "antigas" | "recentes" | "artista";
const KILL_SORT_LABEL: Record<KillSort, string> = { antigas: "Primeira semana", recentes: "Semana mais recente", artista: "Artista (A–Z)" };

/** All Kill por semana: da primeira semana (padrão), da mais recente ou pelo nome do artista. */
function sortKills<T extends ReturnType<typeof readAllKillWeeks>>(result: T, sort: KillSort): T {
  if (result.status !== "ok" || sort === "antigas") return result;
  const rows = [...result.rows];
  if (sort === "recentes") rows.reverse();
  else rows.sort((a, b) => a.artist.name.localeCompare(b.artist.name, "pt-BR") || a.week.number - b.week.number);
  return { ...result, rows };
}
