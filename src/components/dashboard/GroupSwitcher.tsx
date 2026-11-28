"use client";

import { ChevronsUpDown } from "lucide-react";
import type { Group } from "@/domain/types";

/**
 * "Grupo principal: Univerzais" no cabeçalho (dashboard.jpeg).
 * Um <select> nativo transparente cobre a pílula: acessível por teclado e
 * leitor de tela, e abre o seletor do sistema no celular.
 */
export function GroupSwitcher({
  groups,
  value,
  onChange,
}: {
  groups: Group[];
  value: string;
  onChange: (groupId: string) => void;
}) {
  const current = groups.find((g) => g.id === value);
  const initials = (current?.name ?? "?")
    .split(/s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  // Redesign: pílula compacta (inicial + nome); no celular, só a inicial e as setas.
  return (
    <div className="relative flex h-10 max-w-[16rem] min-w-0 items-center gap-2 rounded-full border border-border-strong bg-surface-strong/60 p-1 pr-2.5 transition-colors focus-within:border-primary-300 hover:border-fg-muted sm:pr-3">
      <span aria-hidden className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-500 text-xs font-bold text-fg">
        {initials}
      </span>
      <span className="hidden min-w-0 truncate text-label2 font-semibold text-fg sm:inline">{current?.name}</span>
      <ChevronsUpDown aria-hidden size={16} className="shrink-0 text-fg-muted" />
      <select
        aria-label={`Grupo principal: ${current?.name ?? ""}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        {groups.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
            {g.status === "draft" ? " (rascunho)" : ""}
          </option>
        ))}
      </select>
    </div>
  );
}
