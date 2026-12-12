"use client";

import { useEffect, useState } from "react";
import { CalendarX2, Music2, Radio } from "lucide-react";
import { ActiveFilters } from "@/components/group/ActiveFilters";
import { ChartRow, type ChartRowPanel } from "@/components/group/ChartRow";
import { LatestAchievements } from "@/components/group/Achievements";
import { ExportShareBox, ShareImageDialog, personalSharePreview } from "@/components/group/ExportShare";
import { ChartError, ChartListSkeleton, ChartNoResults, EmptyNewerWeeksNotice } from "@/components/group/ChartStates";
import { SyncLine, WeekStats } from "@/components/group/ChartTab";
import { ChartToolbar } from "@/components/group/ChartToolbar";
import { CATEGORY_PARAM, parseCategory } from "@/components/group/group-url";
import { WeekPicker } from "@/components/group/WeekPicker";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { PERSONAL_CHART_SIZE, latestPersonalWeekWithData, personalSpecialEditions, personalWeeks, readPersonalSpecial, type ProfileSummary } from "@/data/personal-chart";
import { ChartModeToggle, SpecialChartEmpty, SpecialHeader, type ChartMode } from "@/components/group/SpecialChart";
import type { SpecialKind } from "@/domain/special-charts";
import { EMPTY_FILTERS, filterChartEntries, type ChartFilters, type StatKey } from "@/domain/chart-view";
import type { Category, User } from "@/domain/types";
import { chartService, type PersonalChartLoadResult } from "@/services/charts";
import { ProfileWeekSummary, SummaryToggle } from "./ProfileWeekSummary";
import { CATEGORY_OPTIONS } from "@/data/categories";
import { useStoredToggle } from "@/lib/use-stored-toggle";

/** O chart pessoal não tem pontos (prioridades › Decisões da Parte A › Perfil pessoal). */
const PERSONAL_STATS: StatKey[] = ["plays", "peak", "weeks"];

const noneOf: Record<Category, string> = { artist: "Nenhum artista", track: "Nenhuma música", album: "Nenhum álbum" };

/** Aba Charts do perfil: resumo semanal e o ranking semanal da própria pessoa. */
export function PersonalChartTab({
  user,
  summary,
  params,
  onParamsChange,
  onOpenSettings,
}: {
  user: User;
  summary: ProfileSummary;
  params: { get(name: string): string | null };
  onParamsChange: (change: Record<string, string | null>) => void;
  onOpenSettings: () => void;
}) {
  const category = parseCategory(params.get("categoria"));
  const weeks = personalWeeks(user.id);
  const found = weeks.findIndex((w) => w.id === params.get("semana"));
  // Sem ?semana=, abre a última semana com dados (12/12/2026).
  const withData = latestPersonalWeekWithData(user.id, weeks);
  const latest = withData >= 0 ? withData : weeks.length - 1;
  const weekIndex = found >= 0 ? found : latest;
  const week = weekIndex >= 0 ? weeks[weekIndex] : null;

  const [filters, setFilters] = useState<ChartFilters>(EMPTY_FILTERS);
  const [shareOpen, setShareOpen] = useState(false);
  // Especial do perfil: soma dos plays do top 25 de cada semana do período (regras › Charts especiais).
  const [mode, setMode] = useState<ChartMode>("semanal");
  const lists = personalSpecialEditions(user.id, new Date());
  const [pick, setPick] = useState<{ kind: SpecialKind; index: number } | null>(null);
  const special = pick && lists[pick.kind][pick.index] ? pick : { kind: "mensal" as const, index: lists.mensal.length - 1 };
  const specialPeriod = lists[special.kind][special.index];
  const [openPanel, setOpenPanel] = useState<{ itemId: string; panel: ChartRowPanel } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const requestKey = `${user.id}|${week?.id ?? ""}|${category}|${attempt}`;
  const [loaded, setLoaded] = useState<{ key: string; result: PersonalChartLoadResult } | null>(null);

  useEffect(() => {
    let cancelled = false;
    chartService.loadPersonalWeek(user.id, week?.id ?? null, category).then((result) => {
      if (!cancelled) setLoaded({ key: requestKey, result });
    });
    return () => {
      cancelled = true;
    };
  }, [requestKey, user.id, week?.id, category]);

  const loading = loaded?.key !== requestKey;
  const result = loading ? null : loaded.result;
  const view = result?.status === "ok" ? result.view : null;
  const rows = view ? filterChartEntries(view.rows, filters) : [];
  // Lido depois do carregamento da semana (que traz os rankings da pessoa).
  const specialResult = mode === "especial" && specialPeriod && !loading ? readPersonalSpecial(user.id, specialPeriod, category) : null;
  const specialRows = specialResult?.status === "ok" ? filterChartEntries(specialResult.rows, filters) : [];
  const lastSyncAt = "lastSyncAt" in user.lastfm ? (user.lastfm.lastSyncAt ?? null) : null;

  // Resumo semanal aberto ou fechado fica lembrado no navegador (decidido em 28/11/2026).
  const [summaryOpen, toggleSummary] = useStoredToggle("univer25.perfil.resumo-semanal", true);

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
      onChange={(m) => {
        setOpenPanel(null);
        setMode(m);
      }}
      isLatest={weekIndex === latest}
      onGoLatest={() => weeks.length > 0 && selectWeek(weeks[latest].id)}
    />
  );

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="min-w-0">
        <ProfileWeekSummary summary={summary} open={summaryOpen} onToggle={toggleSummary} />

        {week ? (
          <div className={summary.week && summaryOpen ? "mt-14 flex flex-wrap items-end justify-between gap-x-8 gap-y-6" : "flex flex-wrap items-end justify-between gap-x-8 gap-y-6"}>
            {mode === "especial" && specialPeriod ? (
              <SpecialHeader lists={lists} kind={special.kind} index={special.index} onSelect={(kind, index) => setPick({ kind, index })} toggle={toggle} />
            ) : (
              <WeekPicker
                weeks={weeks}
                index={weekIndex}
                onSelect={selectWeek}
                topSlot={toggle}
                titleAction={summary.week && !summaryOpen ? <SummaryToggle open={false} onToggle={toggleSummary} /> : null}
              />
            )}
            {mode === "semanal" ? <WeekStats loading={loading} stats={view?.stats ?? null} /> : null}
          </div>
        ) : null}
        {week && mode === "semanal" && weekIndex === latest ? <EmptyNewerWeeksNotice weeks={weeks} shownIndex={latest} className="mt-6" /> : null}

        <div className="mt-8 flex flex-col gap-4">
          {/* Desktop: categoria e busca, filtro e ajuda na mesma linha (igual ao grupo). */}
          <div className="relative flex flex-wrap items-center gap-2 sm:flex-col sm:flex-nowrap sm:items-stretch sm:gap-4 lg:flex-row lg:items-center">
            <SegmentedControl label="Categoria do chart" options={CATEGORY_OPTIONS} value={category} onChange={selectCategory} size="sm" />
            <ChartToolbar
              filters={filters}
              onFiltersChange={setFilters}
              members={[]}
              disabled={!week}
              statKeys={PERSONAL_STATS}
              searchLabel="Buscar no seu chart"
              help={<PersonalChartHelp />}
              onShare={() => setShareOpen(true)}
            />
          </div>
          <ActiveFilters filters={filters} onChange={setFilters} />
        </div>

        <SyncLine lastSyncAt={null} syncingNames={user.lastfm.status === "syncing" ? [user.displayName] : []} />

        <div className="mt-6" aria-live="polite" aria-busy={loading}>
          {loading ? (
            <ChartListSkeleton />
          ) : specialResult ? (
            specialResult.status === "pending" || specialResult.rows.length === 0 ? (
              <SpecialChartEmpty
                result={specialResult}
                pendingText="O especial do perfil soma os plays do seu top 25 em cada semana do período. Ele sai quando fecha a última semana do período."
              />
            ) : specialRows.length === 0 ? (
              <ChartNoResults onClear={() => setFilters(EMPTY_FILTERS)} />
            ) : (
              <ol aria-label="Seu chart especial" className="flex flex-col">
                {specialRows.map((row) => (
                  <ChartRow
                    key={row.item.id}
                    row={row}
                    category={category}
                    weeks={weeks}
                    weekIndex={weekIndex}
                    chartSize={PERSONAL_CHART_SIZE}
                    hiddenStats={filters.hiddenStats}
                    statKeys={PERSONAL_STATS}
                    panel={openPanel?.itemId === row.item.id ? openPanel.panel : null}
                    onPanelChange={(panel) => setOpenPanel(panel ? { itemId: row.item.id, panel } : null)}
                    special
                  />
                ))}
              </ol>
            )
          ) : result?.status === "error" ? (
            <ChartError message={result.message} onRetry={() => setAttempt((n) => n + 1)} />
          ) : result?.status === "no-history" ? (
            user.lastfm.status === "disconnected" ? (
              <EmptyState
                icon={<Radio size={36} />}
                title="Conecte seu Last.fm"
                description="Seu chart pessoal é montado com o que você ouve. Sem a conexão, ainda não temos nenhuma semana sua."
                action={
                  <Button size="sm" onClick={onOpenSettings}>
                    Ir para a Configuração
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<Music2 size={36} />}
                title="Poxa, nenhum dado ainda"
                description="Seu chart aparece quando a primeira semana com plays fechar (sexta, 00h)."
              />
            )
          ) : result?.status === "empty-week" ? (
            <EmptyState
              icon={<CalendarX2 size={36} />}
              title="Nenhum dado nesta semana"
              description="Não há plays seus registrados nesta semana. Escolha outra semana no Histórico."
            />
          ) : view && view.rows.length === 0 ? (
            <EmptyState
              icon={<Music2 size={36} />}
              title="Poxa, nenhum dado"
              description={`${noneOf[category]} no seu top 25 nesta semana.`}
            />
          ) : view && rows.length === 0 ? (
            <ChartNoResults onClear={() => setFilters(EMPTY_FILTERS)} />
          ) : view ? (
            <>
              <p className="sr-only">
                {rows.length} de {view.rows.length} itens
              </p>
              <ol aria-label={`Seu chart da semana #${view.weekIndex + 1}`} className="flex flex-col">
                {rows.map((row) => (
                  <ChartRow
                    key={row.item.id}
                    row={row}
                    category={category}
                    weeks={weeks}
                    weekIndex={view.weekIndex}
                    chartSize={PERSONAL_CHART_SIZE}
                    hiddenStats={filters.hiddenStats}
                    statKeys={PERSONAL_STATS}
                    panel={openPanel?.itemId === row.item.id ? openPanel.panel : null}
                    onPanelChange={(panel) => setOpenPanel(panel ? { itemId: row.item.id, panel } : null)}
                  />
                ))}
              </ol>
              <p className="mt-6 text-label2 text-fg-muted">Chart pessoal a partir de dados fictícios.</p>
            </>
          ) : null}
        </div>
        {/* Última sincronização no fim do chart (decidido em 01/12/2026). */}
        <SyncLine lastSyncAt={lastSyncAt} syncingNames={[]} />
      </div>
      <div className="mt-2 lg:flex lg:flex-col">
        {/* Últimas conquistas e Exportar no roxo; só o Exportar acompanha a rolagem (como no grupo, 09/12/2026). */}
        <aside aria-label="Conquistas e compartilhar" className="hidden flex-col gap-8 lg:flex lg:flex-1">
          <LatestAchievements userId={user.id} />
          <div className="sticky top-6">
            <ExportShareBox preview={personalSharePreview(user)} />
          </div>
        </aside>
      </div>
      <ShareImageDialog preview={personalSharePreview(user)} open={shareOpen} onClose={() => setShareOpen(false)} />
    </div>
  );
}

/** Ajuda do chart pessoal: o mesmo vocabulário do grupo, sem pontos. */
function PersonalChartHelp() {
  return (
    <div className="max-h-[60vh] space-y-4 overflow-y-auto text-body3 text-fg/90">
      <section>
        <h3 className="text-body1 font-extrabold text-fg">Como funciona o seu chart?</h3>
        <p className="mt-2">
          É o seu top 25 de cada semana (sexta 00h a quinta 23h59, horário de Brasília), com o que o Last.fm registrou.
          Ele não tem pontos: a pontuação só existe no chart dos grupos.
        </p>
      </section>
      <hr className="border-fg-muted/40" />
      <section>
        <h3 className="font-bold text-fg">Números do card</h3>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="font-bold">Plays</dt>
          <dd>quantas vezes você ouviu na semana.</dd>
          <dt className="font-bold">Pico</dt>
          <dd>melhor posição que o item já teve no seu chart.</dd>
          <dt className="font-bold">Semanas</dt>
          <dd>quantas semanas o item passou no seu top 25.</dd>
        </dl>
      </section>
      <section>
        <h3 className="font-bold text-fg">Movimentos</h3>
        <ul className="mt-2 space-y-1">
          <li><b>NEW</b>: primeira vez no seu chart.</li>
          <li><b>RE</b>: já esteve, saiu e voltou.</li>
          <li><b>↑ / ↓</b>: subiu ou caiu em relação à semana anterior.</li>
          <li><b>=</b>: manteve a posição.</li>
        </ul>
      </section>
      <section>
        <h3 className="font-bold text-fg">Chart Run</h3>
        <p className="mt-2">No <b>+</b> de cada item: as posições semana a semana desde a estreia. “–” é uma semana fora do top 25.</p>
      </section>
    </div>
  );
}
