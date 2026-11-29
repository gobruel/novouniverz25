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
  return (
    // Teste do redesign: uma linha só, largura fixa (nunca quebra nem estica); o nome é cortado com "…".
    // Desktop: "Grupo principal: Nome"; celular: só o nome.
    <div
      title={current?.name}
      className="relative flex h-11 w-[6.5rem] shrink-0 items-center justify-between gap-2 rounded-full border border-fg-muted/50 px-3 transition-colors focus-within:border-primary-500 hover:border-fg sm:h-12 sm:w-[17rem] sm:px-5"
    >
      <span className="min-w-0 truncate text-label2">
        <span className="hidden sm:inline">Grupo principal: </span>
        <b className="font-bold text-primary-200">{current?.name}</b>
      </span>
      <ChevronsUpDown aria-hidden size={18} className="shrink-0" />
      <select
        aria-label="Grupo principal"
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
