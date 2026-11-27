import { FilterChip } from "@/components/ui/Tag";
import { getUser } from "@/data/repository";
import { activeFilterChips, EMPTY_FILTERS, removeFilter, type ChartFilters } from "@/domain/chart-view";

/** Etiquetas removíveis dos filtros ativos, com "Limpar tudo". */
export function ActiveFilters({ filters, onChange }: { filters: ChartFilters; onChange: (f: ChartFilters) => void }) {
  const chips = activeFilterChips(filters, (id) => getUser(id)?.displayName ?? "membro");
  if (chips.length === 0) return null;
  return (
    <div role="group" aria-label="Filtros ativos" className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <FilterChip key={chip.id} onRemove={() => onChange(removeFilter(filters, chip.key))}>
          {chip.label}
        </FilterChip>
      ))}
      <button
        type="button"
        onClick={() => onChange(EMPTY_FILTERS)}
        className="ml-1 text-label2 font-semibold text-secondary-500 underline-offset-2 hover:underline"
      >
        Limpar tudo
      </button>
    </div>
  );
}
