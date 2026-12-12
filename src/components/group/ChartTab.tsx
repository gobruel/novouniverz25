"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { CountTile } from "@/components/ui/Stat";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { groupSyncSummary, groupWeeks, latestGroupWeekWithData } from "@/data/group-chart";
import { useInteractionCounts } from "@/data/feed";
import { listActiveMembers } from "@/data/repository";
import { EMPTY_FILTERS, filterChartEntries, type ChartFilters } from "@/domain/chart-view";
import type { Category, Group } from "@/domain/types";
import { formatDateTime, formatNumber } from "@/lib/format";
import { chartService, type ChartLoadResult } from "@/services/charts";
import { ActiveFilters } from "./ActiveFilters";
import { ChartRow, type ChartRowPanel } from "./ChartRow";
import { GroupStatsSidebar } from "./GroupStatsSidebar";
import { ChartError, ChartListSkeleton, EmptyNewerWeeksNotice, ChartNoHistory, ChartNoResults, ChartUnavailable, EmptyCategory } from "./ChartStates";
import { ChartToolbar } from "./ChartToolbar";
import { CATEGORY_PARAM, findWeekIndex, parseCategory } from "./group-url";
import { CATEGORY_OPTIONS } from "@/data/categories";
import { WeekPicker } from "./WeekPicker";
import { ShareImageDialog, groupSharePreview, specialSharePreview } from "./ExportShare";
import { ChartModeToggle, SpecialChartEmpty, SpecialHeader, type ChartMode } from "./SpecialChart";
import { groupSpecialEditions, readSpecialChart } from "@/data/special-charts";
import type { SpecialKind } from "@/domain/special-charts";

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
  // ?semana= aceita o número (5) ou o ID; sem ele (ou se não existir), abre a última semana com dados
  // (12/12/2026: antes abria a mais recente, mesmo vazia).
  const found = findWeekIndex(weeks, requested);
  const withData = latestGroupWeekWithData(group, weeks);
  const latest = withData >= 0 ? withData : weeks.length - 1;
  const weekIndex = found >= 0 ? found : latest;
  const week = weekIndex >= 0 ? weeks[weekIndex] : null;

  const [filters, setFilters] = useState<ChartFilters>(EMPTY_FILTERS);
  // ?item=<id> (card do Feed): rola até o item e destaca por um instante.
  const targetItem = params.get("item");
  useEffect(() => {
    if (!targetItem) return;
    const el = document.getElementById(`item-${targetItem}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    el.classList.add("ring-2", "ring-secondary-500");
    const t = window.setTimeout(() => el.classList.remove("ring-2", "ring-secondary-500"), 2200);
    return () => window.clearTimeout(t);
  }, [targetItem, weekIndex, category]);
  const [shareOpen, setShareOpen] = useState(false);
  // ?especial=<período> (aviso do sino) abre direto o chart especial.
  const requestedSpecial = params.get("especial");
  const [mode, setMode] = useState<ChartMode>(requestedSpecial ? "especial" : "semanal");
  // Especiais: listas por tipo, da edição mais antiga para a mais recente; abre no mês mais recente.
  const lists = groupSpecialEditions(group, new Date());
  const [pick, setPick] = useState<{ kind: SpecialKind; index: number } | null>(() => {
    for (const kind of Object.keys(lists) as SpecialKind[]) {
      const index = lists[kind].findIndex((p) => p.id === requestedSpecial);
      if (index >= 0) return { kind, index };
    }
    return null;
  });
  const special = pick && lists[pick.kind][pick.index] ? pick : { kind: "mensal" as const, index: lists.mensal.length - 1 };
  const specialPeriod = lists[special.kind][special.index];
  const specialResult = mode === "especial" && specialPeriod ? readSpecialChart(group, specialPeriod, category) : null;
  const specialShare = specialResult?.status === "ok" && specialPeriod ? specialSharePreview(group, specialPeriod) : null;
  const specialRows = specialResult?.status === "ok" ? filterChartEntries(specialResult.rows, filters) : [];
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
  // Especial: a interação fica presa ao período (guardada na última semana dele).
  const specialWeekId = specialResult?.status === "ok" ? (specialResult.weekIds.at(-1) ?? null) : null;
  const specialCounts = useInteractionCounts(group.id, specialWeekId, category, specialPeriod?.id ?? "");
  const loading = loaded?.key !== requestKey;
  const result = loading ? null : loaded.result;
  const view = result?.status === "ok" ? result.view : null;
  const rows = view ? filterChartEntries(view.rows, filters) : [];
  const sync = groupSyncSummary(listActiveMembers(group));

  function selectWeek(id: string) {
    setOpenPanel(null);
    onParamsChange({ semana: id === weeks[latest]?.id ? null : id });
  }

  function selectCategory(c: Category) {
    setOpenPanel(null);
    onParamsChange({ categoria: c === "artist" ? null : CATEGORY_PARAM[c] });
  }

  const toggle = (
    <ChartModeToggle
      mode={mode}
      onChange={setMode}
      isLatest={weekIndex === latest}
      onGoLatest={() => weeks.length > 0 && selectWeek(weeks[latest].id)}
    />
  );

  return (
    <div>
      {week ? (
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
          {/* Semanal/Especial no lugar do "Atual"; o especial soma os charts semanais do período. */}
          {mode === "especial" && specialPeriod ? (
            <SpecialHeader lists={lists} kind={special.kind} index={special.index} onSelect={(kind, index) => setPick({ kind, index })} toggle={toggle} />
          ) : (
            <WeekPicker weeks={weeks} index={weekIndex} onSelect={selectWeek} topSlot={toggle} />
          )}
          {mode === "semanal" ? <WeekStats loading={loading} stats={view?.chart.stats ?? null} /> : null}
        </div>
      ) : null}
      {week && mode === "semanal" && weekIndex === latest ? <EmptyNewerWeeksNotice weeks={weeks} shownIndex={latest} className="mt-6" /> : null}

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0">
          <div className="mt-8 flex flex-col gap-4">
            {/* Desktop: categoria e busca, filtro, compartilhar e ajuda na mesma linha. */}
            <div className="relative flex flex-wrap items-center gap-2 sm:flex-col sm:flex-nowrap sm:items-stretch sm:gap-4 lg:flex-row lg:items-center">
              <SegmentedControl label="Categoria do chart" options={CATEGORY_OPTIONS} value={category} onChange={selectCategory} size="sm" />
              <ChartToolbar filters={filters} onFiltersChange={setFilters} members={listActiveMembers(group)} disabled={!week} onShare={() => setShareOpen(true)} />
            </div>
            <ActiveFilters filters={filters} onChange={setFilters} />
          </div>

          <SyncLine lastSyncAt={null} syncingNames={sync.syncing.map((u) => u.displayName)} />

          {view?.chart.status === "closing" ? (
            <Alert tone="info" className="mt-6">
              Semana em fechamento: o chart sai quando a sincronização de todos os membros terminar.
            </Alert>
          ) : null}

          <div className="mt-6" aria-live="polite" aria-busy={loading}>
            {specialResult ? (
              specialResult.status === "pending" || specialResult.rows.length === 0 ? (
                <SpecialChartEmpty result={specialResult} />
              ) : specialRows.length === 0 ? (
                <ChartNoResults onClear={() => setFilters(EMPTY_FILTERS)} />
              ) : (
                <ol aria-label="Chart especial" className="flex flex-col">
                  {specialRows.map((row) => (
                    <ChartRow
                      key={row.item.id}
                      row={row}
                      category={category}
                      weeks={weeks}
                      weekIndex={weekIndex}
                      chartSize={group.chartSize}
                      hiddenStats={filters.hiddenStats}
                      panel={openPanel?.itemId === row.item.id ? openPanel.panel : null}
                      onPanelChange={(panel) => setOpenPanel(panel ? { itemId: row.item.id, panel } : null)}
                      special
                      interaction={
                        specialWeekId && specialPeriod
                          ? {
                              ref: { groupId: group.id, weekId: specialWeekId, category, itemId: row.item.id, period: specialPeriod.id },
                              comments: specialCounts.status === "ready" ? (specialCounts.data[row.item.id]?.comments ?? 0) : 0,
                              reactions: specialCounts.status === "ready" ? (specialCounts.data[row.item.id]?.reactions ?? 0) : 0,
                            }
                          : undefined
                      }
                    />
                  ))}
                </ol>
              )
            ) : loading ? (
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
          {/* Última sincronização no fim do chart (decidido em 01/12/2026). */}
          <SyncLine lastSyncAt={sync.lastSyncAt} syncingNames={[]} />
        </div>
        <div className="mt-8 lg:flex lg:flex-col">
          {specialResult ? (
            <GroupStatsSidebar
              group={group}
              weekIds={specialResult.status === "ok" ? specialResult.weekIds : []}
              category={category}
              specialItems={specialResult.status === "ok" ? specialResult.rows.map((r) => r.item) : []}
              sharePreview={specialShare}
            />
          ) : (
            <GroupStatsSidebar group={group} weekIds={week ? [week.id] : []} category={category} sharePreview={groupSharePreview(group, week?.id)} />
          )}
        </div>
      </div>
      <ShareImageDialog preview={specialResult ? specialShare : groupSharePreview(group, week?.id)} open={shareOpen} onClose={() => setShareOpen(false)} />
    </div>
  );
}

/** Estreias / Subiram / Saíram e plays da semana (soma do ranking exibido). */
export function WeekStats({ loading, stats }: { loading: boolean; stats: { debuts: number; climbers: number; dropouts: number; totalPlays: number } | null }) {
  if (!stats) {
    return loading ? <span className="sr-only">Carregando números da semana…</span> : null;
  }
  return (
    <dl aria-label="Números da semana" className="flex items-start gap-6 sm:gap-8">
      <div><dt className="sr-only">Estreias</dt><dd><CountTile value={stats.debuts} label="Estreias" tone="new" /></dd></div>
      <div><dt className="sr-only">Subiram</dt><dd><CountTile value={stats.climbers} label="Subiram" tone="up" /></dd></div>
      <div><dt className="sr-only">Saíram</dt><dd><CountTile value={stats.dropouts} label="Saíram" tone="out" /></dd></div>
      <div className="flex flex-col items-center gap-1.5">
        <dt className="order-2 font-mono text-label2 text-fg-muted">Plays</dt>
        <dd className="inline-flex h-7 items-center font-mono text-label1 font-bold tabular-nums">{formatNumber(stats.totalPlays)}</dd>
      </div>
    </dl>
  );
}

/** Última sincronização sempre visível e quem ainda está sincronizando. */
export function SyncLine({ lastSyncAt, syncingNames }: { lastSyncAt: string | null; syncingNames: string[] }) {
  if (!lastSyncAt && syncingNames.length === 0) return null;
  return (
    <p role="status" className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-label2 text-fg-muted">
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
