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
    // Teste do redesign: largura fixa (nunca quebra nem estica); nome cortado com "…".
    // Desktop: "Grupo principal" em cima e o nome embaixo; celular: só o nome.
    <div
      title={current?.name}
      className="relative flex h-11 w-[6.5rem] shrink-0 items-center justify-between gap-1.5 rounded-full border border-fg-muted/50 px-3 transition-colors focus-within:border-primary-500 hover:border-fg sm:h-12 sm:w-[16rem] sm:px-5"
    >
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="hidden text-xs text-fg-muted sm:block">Grupo principal</span>
        <b className="truncate text-label2 font-bold text-primary-200">{current?.name}</b>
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
