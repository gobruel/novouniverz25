"use client";

import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Popover } from "@/components/ui/Popover";
import type { Group } from "@/domain/types";
import { cn } from "@/lib/cn";

/**
 * "Grupo principal: Univerzais" no cabeçalho (dashboard.jpeg).
 * Teste do redesign: uma linha só, largura fixa (nunca quebra nem estica; o nome é
 * cortado com "…"); a lista abre num painel no estilo do site, no lugar da lista
 * do sistema. Desktop: "Grupo principal: Nome"; celular: só o nome.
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
  const [open, setOpen] = useState(false);
  const current = groups.find((g) => g.id === value);
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      label="Escolher o grupo principal"
      width="w-72"
      className="p-2!"
      trigger={(props) => (
        <button
          type="button"
          {...props}
          title={current?.name}
          aria-label={`Grupo principal: ${current?.name ?? ""}. Trocar`}
          className={cn(
            "flex h-11 w-[6.5rem] shrink-0 items-center justify-between gap-2 rounded-full border px-3 transition-colors hover:border-fg sm:h-12 sm:w-[17rem] sm:px-5",
            open ? "border-primary-500" : "border-fg-muted/50",
          )}
        >
          <span className="min-w-0 truncate text-label2">
            <span className="hidden sm:inline">Grupo principal: </span>
            <b className="font-bold text-primary-200">{current?.name}</b>
          </span>
          <ChevronsUpDown aria-hidden size={18} className="shrink-0" />
        </button>
      )}
    >
      <p className="px-3 pt-1 pb-2 text-xs font-semibold tracking-wide text-fg-muted uppercase">Grupo principal</p>
      <ul className="flex flex-col">
        {groups.map((g) => {
          const selected = g.id === value;
          return (
            <li key={g.id}>
              <button
                type="button"
                aria-current={selected || undefined}
                onClick={() => {
                  setOpen(false);
                  if (!selected) onChange(g.id);
                }}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-body3 transition-colors hover:bg-white/5",
                  selected && "bg-white/10",
                )}
              >
                <span className="min-w-0 flex-1 truncate font-bold">{g.name}</span>
                {g.status === "draft" ? <span className="shrink-0 text-xs text-warning-500">rascunho</span> : null}
                {selected ? <Check aria-hidden size={16} className="shrink-0 text-secondary-500" /> : null}
              </button>
            </li>
          );
        })}
      </ul>
    </Popover>
  );
}
