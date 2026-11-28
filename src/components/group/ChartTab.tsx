"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { CountTile } from "@/components/ui/Stat";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { groupSyncSummary, groupWeeks } from "@/data/group-chart";
import { useInteractionCounts } from "@/data/feed";
import { listActiveMembers } from "@/data/repository";
import { EMPTY_FILTERS, filterChartEntries, type ChartFilters } from "@/domain/chart-view";
import type { Category, Group } from "@/domain/types";
import { formatDateTime, formatNumber } from "@/lib/format";
import { chartService, type ChartLoadResult } from "@/services/charts";
import { ActiveFilters } from "./ActiveFilters";
import { ChartRow, type ChartRowPanel } from "./ChartRow";
import { GroupStatsSidebar } from "./GroupStatsSidebar";
import { ChartError, ChartListSkeleton, ChartNoHistory, ChartNoResults, ChartUnavailable, EmptyCategory } from "./ChartStates";
import { ChartToolbar } from "./ChartToolbar";
import { CATEGORY_PARAM, parseCategory } from "./group-url";
import { CATEGORY_OPTIONS } from "@/data/categories";
import { WeekPicker } from "./WeekPicker";

/** Aba Chart: categorias, semanas, busca, filtros e ranking. */
export function ChartTab({
  group,
  params,
  onParamsChange,
}: {
  group: Group;
  params: URLSearchParams | { get(name: string): string | null };
  onParamsChange: (change: Record<string, string | null>) => void;
}) {
  const category = parseCategory(params.get("categoria"));
  const weeks = groupWeeks(group);
  const requested = params.get("semana");
  // Sem ?semana= (ou com uma semana que não existe), abre a mais recente.
  const found = weeks.findIndex((w) => w.id === requested);
  const weekIndex = found >= 0 ? found : weeks.length - 1;
  const week = weekIndex >= 0 ? weeks[weekIndex] : null;

  const [filters, setFilters] = useState<ChartFilters>(EMPTY_FILTERS);
  const [openPanel, setOpenPanel] = useState<{ itemId: string; panel: ChartRowPanel } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const requestKey = `${group.id}|${week?.id ?? ""}|${category}|${attempt}`;
  const [loaded, setLoaded] = useState<{ key: string; result: ChartLoadResult } | null>(null);

  useEffect(() => {
    let cancelled = false;
    chartService.loadGroupWeek(group.id, week?.id ?? null, category).then((result) => {
      if (!cancelled) setLoaded({ key: requestKey, result });
    });
    return () => {
      cancelled = true;
    };
  }, [requestKey, group.id, week?.id, category]);

  // Balão de cada linha: uma contagem por semana e categoria (o detalhe só ao abrir).
  const counts = useInteractionCounts(group.id, week?.id ?? null, category);
  const loading = loaded?.key !== requestKey;
  const result = loading ? null : loaded.result;
  const view = result?.status === "ok" ? result.view : null;
  const rows = view ? filterChartEntries(view.rows, filters) : [];
  const sync = groupSyncSummary(listActiveMembers(group));

  function selectWeek(id: string) {
    setOpenPanel(null);
    onParamsChange({ semana: id === weeks[weeks.length - 1]?.id ? null : id });
  }

  function selectCategory(c: Category) {
    setOpenPanel(null);
    onParamsChange({ categoria: c === "artist" ? null : CATEGORY_PARAM[c] });
  }

  return (
    <div>
      {week ? (
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
          <WeekPicker weeks={weeks} index={weekIndex} onSelect={selectWeek} />
          <WeekStats loading={loading} stats={view?.chart.stats ?? null} />
        </div>
      ) : null}

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0">
          <div className="mt-6 flex flex-col gap-3">
            {/* Categoria, busca, filtro, compartilhar e ajuda numa linha só no desktop (redesign). */}
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <SegmentedControl
                label="Categoria do chart"
                options={CATEGORY_OPTIONS}
                value={category}
                onChange={selectCategory}
                size="sm"
                className="w-full justify-between md:w-fit [&>button]:flex-1 md:[&>button]:flex-none"
              />
              <ChartToolbar filters={filters} onFiltersChange={setFilters} members={listActiveMembers(group)} disabled={!week} />
            </div>
            <ActiveFilters filters={filters} onChange={setFilters} />
          </div>

          <SyncLine lastSyncAt={sync.lastSyncAt} syncingNames={sync.syncing.map((u) => u.displayName)} />

          {view?.chart.status === "closing" ? (
            <Alert tone="info" className="mt-6">
              Semana em fechamento: o chart sai quando a sincronização de todos os membros terminar.
            </Alert>
          ) : null}

          <div className="mt-4" aria-live="polite" aria-busy={loading}>
            {loading ? (
              <ChartListSkeleton />
            ) : result?.status === "error" ? (
              <ChartError message={result.message} onRetry={() => setAttempt((n) => n + 1)} />
            ) : result?.status === "no-history" ? (
              <ChartNoHistory group={group} />
            ) : result?.status === "unavailable" ? (
              <ChartUnavailable />
            ) : view && view.rows.length === 0 ? (
              <EmptyCategory category={category} />
            ) : view && rows.length === 0 ? (
              <ChartNoResults onClear={() => setFilters(EMPTY_FILTERS)} />
            ) : view ? (
              <>
                <p className="sr-only">
                  {rows.length} de {view.rows.length} itens
                </p>
                <ol aria-label={`Chart da semana #${view.weekIndex + 1}`} className="flex flex-col">
                  {rows.map((row) => (
                    <ChartRow
                      key={row.item.id}
                      row={row}
                      category={category}
                      weeks={weeks}
                      weekIndex={view.weekIndex}
                      chartSize={group.chartSize}
                      hiddenStats={filters.hiddenStats}
                      panel={openPanel?.itemId === row.item.id ? openPanel.panel : null}
                      onPanelChange={(panel) => setOpenPanel(panel ? { itemId: row.item.id, panel } : null)}
                      interaction={{
                        ref: { groupId: group.id, weekId: view.week.id, category, itemId: row.item.id },
                        comments: counts.status === "ready" ? (counts.data[row.item.id]?.comments ?? 0) : 0,
                        reactions: counts.status === "ready" ? (counts.data[row.item.id]?.reactions ?? 0) : 0,
                      }}
                    />
                  ))}
                </ol>
                {view.chart.provisional ? (
                  <p className="mt-6 text-label2 text-fg-muted">Chart provisório, a partir de dados fictícios.</p>
                ) : null}
              </>
            ) : null}
          </div>
        </div>
        <div className="mt-8">
          <GroupStatsSidebar group={group} weekId={week?.id ?? null} category={category} />
        </div>
      </div>
    </div>
  );
}

/** Estreias / Subiram / Saíram e plays da semana (soma do ranking exibido). */
export function WeekStats({ loading, stats }: { loading: boolean; stats: { debuts: number; climbers: number; dropouts: number; totalPlays: number } | null }) {
  if (!stats) {
    return loading ? <span className="sr-only">Carregando números da semana…</span> : null;
  }
  return (
    <dl aria-label="Números da semana" className="flex w-full items-start justify-between gap-6 rounded-xl border border-border bg-surface px-4 py-3 sm:w-auto sm:justify-start sm:gap-8 sm:border-0 sm:bg-transparent sm:p-0">
      <div><dt className="sr-only">Estreias</dt><dd><CountTile value={stats.debuts} label="Estreias" tone="new" /></dd></div>
      <div><dt className="sr-only">Subiram</dt><dd><CountTile value={stats.climbers} label="Subiram" tone="up" /></dd></div>
      <div><dt className="sr-only">Saíram</dt><dd><CountTile value={stats.dropouts} label="Saíram" tone="out" /></dd></div>
      <div className="flex flex-col items-center gap-1.5">
        <dt className="order-2 text-label2 text-fg-subtle">Plays</dt>
        <dd className="font-mono text-h4 font-semibold tabular-nums">{formatNumber(stats.totalPlays)}</dd>
      </div>
    </dl>
  );
}

/** Última sincronização sempre visível e quem ainda está sincronizando. */
export function SyncLine({ lastSyncAt, syncingNames }: { lastSyncAt: string | null; syncingNames: string[] }) {
  if (!lastSyncAt && syncingNames.length === 0) return null;
  return (
    <p role="status" className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-label2 text-fg-subtle">
      {lastSyncAt ? <span>Última sincronização: {formatDateTime(lastSyncAt)}</span> : null}
      {syncingNames.length > 0 ? (
        <span className="inline-flex items-center gap-1.5 text-info-200">
          <RefreshCw aria-hidden size={13} className="animate-spin" />
          Sincronização em andamento: {syncingNames.join(", ")}
        </span>
      ) : null}
    </p>
  );
}
