"use client";

import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Equal, HelpCircle, RotateCcw, Share2, SlidersHorizontal, Sparkles } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Checkbox } from "@/components/ui/Checkbox";
import { IconButton } from "@/components/ui/IconButton";
import { Popover } from "@/components/ui/Popover";
import { SearchField } from "@/components/ui/TextField";
import { EMPTY_FILTERS, MOVEMENT_FILTER_LABEL, MOVEMENTS, STAT_KEYS, STAT_LABEL, type ChartFilters, type StatKey } from "@/domain/chart-view";
import type { Movement, User } from "@/domain/types";
import { cn } from "@/lib/cn";

const MOVEMENT_ICON: Record<Movement, ReactNode> = {
  new: <Sparkles aria-hidden size={16} />,
  up: <ArrowUp aria-hidden size={16} />,
  down: <ArrowDown aria-hidden size={16} />,
  same: <Equal aria-hidden size={16} />,
  "re-entry": <RotateCcw aria-hidden size={16} />,
};

/** Busca, Filtro, Compartilhar e Ajuda (filtro ranking 1/2.jpeg). */
export function ChartToolbar({
  filters,
  onFiltersChange,
  members,
  disabled,
  statKeys = STAT_KEYS,
  help,
  searchLabel = "Buscar no chart",
  onShare,
}: {
  filters: ChartFilters;
  onFiltersChange: (f: ChartFilters) => void;
  /** Membros do "Ouvido por" (vazio: a seção não aparece). */
  members: User[];
  disabled?: boolean;
  /** Números que este chart tem (o pessoal não tem pontos). */
  statKeys?: StatKey[];
  /** Texto da Ajuda; sem ele, a explicação do chart do grupo. */
  help?: ReactNode;
  searchLabel?: string;
  /** Abre "Compartilhar" (copiar link) (só no chart do grupo, por enquanto). */
  onShare?: () => void;
}) {
  const [filterOpen, setFilterOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const activeCount = filters.movements.length + filters.hiddenStats.length + filters.listeners.length;

  return (
    // Celular: o wrapper some (contents); o seletor ocupa a linha de cima e a busca divide a de baixo com os ícones (cabe em qualquer largura).
    <div className="contents sm:relative sm:flex sm:min-w-0 sm:flex-1 sm:flex-nowrap sm:items-center sm:gap-2">
      <SearchField
        label={searchLabel}
        placeholder="Buscar item ou artista"
        value={filters.query}
        onChange={(e) => onFiltersChange({ ...filters, query: e.target.value })}
        disabled={disabled}
        className="min-w-0 flex-1 basis-40 sm:basis-auto"
      />
      <Popover
        open={filterOpen}
        onOpenChange={setFilterOpen}
        label="Filtros do chart"
        width="w-auto sm:w-[24rem]"
        mobileFullWidth
        trigger={(props) => (
          <button
            type="button"
            {...props}
            disabled={disabled}
            className={cn(
              // Só o ícone, redondo como Compartilhar e Ajuda; o número de filtros ativos fica no canto.
              "relative inline-flex size-10 shrink-0 items-center justify-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-40",
              activeCount > 0 || filterOpen ? "border-secondary-500 text-secondary-500" : "border-fg-muted/50 hover:border-fg",
            )}
            aria-label={activeCount > 0 ? `Filtro (${activeCount} ativos)` : "Filtro"}
            title="Filtro"
          >
            <SlidersHorizontal aria-hidden size={18} />
            {activeCount > 0 ? (
              <span aria-hidden className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-secondary-500 px-1 text-xs font-bold text-neutral-950">
                {activeCount}
              </span>
            ) : null}
          </button>
        )}
      >
        <FilterPanel filters={filters} onChange={onFiltersChange} members={members} statKeys={statKeys} />
      </Popover>
      <IconButton
        size="md"
        className="size-10"
        label={onShare ? "Compartilhar" : "Compartilhar (em breve)"}
        icon={<Share2 size={18} />}
        disabled={!onShare}
        onClick={onShare}
      />
      <Popover
        open={helpOpen}
        onOpenChange={setHelpOpen}
        label="Como funciona o chart"
        width="w-auto sm:w-[26rem]"
        mobileFullWidth
        trigger={(props) => (
          <IconButton
            size="md"
            className="size-10"
            label="Como funciona o chart"
            icon={<HelpCircle size={18} />}
            active={helpOpen}
            {...props}
          />
        )}
      >
        {help ?? <ChartHelp />}
      </Popover>
    </div>
  );
}

/** Cada marcação vale na hora: a lista e as etiquetas mudam enquanto o painel está aberto. */
function FilterPanel({
  filters,
  onChange,
  members,
  statKeys,
}: {
  filters: ChartFilters;
  onChange: (f: ChartFilters) => void;
  members: User[];
  statKeys: StatKey[];
}) {
  const toggle = <T,>(list: T[], value: T, on: boolean) => (on ? [...list, value] : list.filter((x) => x !== value));
  const anyActive = filters.movements.length + filters.hiddenStats.length + filters.listeners.length > 0;

  return (
    <div>
      <div className="grid grid-cols-2 gap-6">
        <fieldset>
          <legend className="text-label3 tracking-wide uppercase">Estatísticas</legend>
          <div className="mt-3 flex flex-col gap-2.5">
            {statKeys.map((s) => (
              <Checkbox
                key={s}
                label={STAT_LABEL[s]}
                checked={!filters.hiddenStats.includes(s)}
                onChange={(e) => onChange({ ...filters, hiddenStats: toggle(filters.hiddenStats, s, !e.target.checked) })}
              />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-label3 tracking-wide uppercase">Movimento</legend>
          <div className="mt-3 flex flex-col gap-2.5">
            {MOVEMENTS.map((m) => (
              <Checkbox
                key={m}
                label={
                  <span className="inline-flex items-center gap-1.5">
                    <span className="text-secondary-500">{MOVEMENT_ICON[m]}</span>
                    {MOVEMENT_FILTER_LABEL[m]}
                  </span>
                }
                checked={filters.movements.includes(m)}
                onChange={(e) => onChange({ ...filters, movements: toggle(filters.movements, m, e.target.checked) })}
              />
            ))}
          </div>
        </fieldset>
      </div>
      {members.length > 0 ? (
        <fieldset className="mt-6">
          <legend className="text-label3 tracking-wide uppercase">Ouvido por</legend>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {members.map((u) => (
              <Checkbox
                key={u.id}
                label={
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <span aria-hidden className="inline-flex">
                      <Avatar person={u} size="xs" className="ring-0" />
                    </span>
                    <span className="truncate">{u.displayName.split(" ")[0]}</span>
                  </span>
                }
                checked={filters.listeners.includes(u.id)}
                onChange={(e) => onChange({ ...filters, listeners: toggle(filters.listeners, u.id, e.target.checked) })}
              />
            ))}
          </div>
        </fieldset>
      ) : null}
      <p className="mt-4 text-label2 text-fg-muted">
        {members.length > 0
          ? "Sem movimento ou membro marcado, o chart mostra todos os itens. \"Ouvido por\" mostra o que está no top 25 de quem você marcar."
          : "Sem movimento marcado, o chart mostra todos os itens."}
      </p>
      {anyActive ? (
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => onChange({ ...EMPTY_FILTERS, query: filters.query })}
            className="text-label2 font-semibold text-secondary-500 underline-offset-2 hover:underline"
          >
            Limpar filtros
          </button>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Ajuda: explicação baseada em regras-do-univer25.md › Cálculo do ranking,
 * Status e movimentos e Chart Run. (O texto de exemplo do Figma fala em
 * bônus de repeat e feed, que não existem nas regras.)
 */
function ChartHelp() {
  return (
    <div className="max-h-[60vh] space-y-4 overflow-y-auto text-body3 text-fg/90">
      <section>
        <h3 className="text-body1 font-extrabold text-fg">Como funciona o chart?</h3>
        <p className="mt-2">
          Toda semana (sexta 00h a quinta 23h59, horário de Brasília) cada membro tem o seu top 25. O 1º lugar vale 25
          pontos, o 2º vale 24, e assim até o 25º, que vale 1. O chart do grupo soma os pontos de todos os membros.
        </p>
        <p className="mt-2">
          Só conta o que está no top 25 de alguém. Em caso de empate, ganha quem tem mais plays entre esses membros; se
          ainda empatar, vale a ordem alfabética.
        </p>
      </section>
      <hr className="border-fg-muted/40" />
      <section>
        <h3 className="font-bold text-fg">Números do card</h3>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="font-bold">Plays</dt>
          <dd>soma dos plays de quem tem o item no top 25.</dd>
          <dt className="font-bold">Pontos</dt>
          <dd>soma dos pontos dos membros.</dd>
          <dt className="font-bold">Pico</dt>
          <dd>melhor posição que o item já teve no grupo.</dd>
          <dt className="font-bold">Semanas</dt>
          <dd>quantas semanas o item passou no chart.</dd>
        </dl>
      </section>
      <section>
        <h3 className="font-bold text-fg">Movimentos</h3>
        <ul className="mt-2 space-y-1">
          <li><b>NEW</b>: primeira vez no chart do grupo.</li>
          <li><b>RE</b>: já esteve no chart, saiu e voltou.</li>
          <li><b>↑ / ↓</b>: subiu ou caiu, com quantas posições, em relação à semana anterior.</li>
          <li><b>=</b>: manteve a posição.</li>
        </ul>
      </section>
      <section>
        <h3 className="font-bold text-fg">Chart Run</h3>
        <p className="mt-2">
          No <b>+</b> de cada item: as posições semana a semana desde a estreia. “–” é uma semana fora do chart. Os
          ouvintes aparecem por plays, do maior para o menor.
        </p>
      </section>
    </div>
  );
}
