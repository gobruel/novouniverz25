"use client";

import { useState, type FormEvent } from "react";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { CHART_SIZES } from "@/domain/constants";
import type { Group } from "@/domain/types";
import { cn } from "@/lib/cn";
import { formatDayLong } from "@/lib/format";
import { SettingsField, SettingsSection } from "@/components/ui/SettingsCard";
import { groupService } from "@/services/groups";
import type { Feedback } from "@/components/ui/settings-feedback";

export function InfoCard({ group, userId, admin, onFeedback }: { group: Group; userId: string; admin: boolean; onFeedback: (f: Feedback) => void }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(group.name);
  const [tagline, setTagline] = useState(group.tagline ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Dê um nome ao grupo.");
      return;
    }
    setSaving(true);
    const result = await groupService.updateInfo(group.id, { name, tagline }, userId);
    setSaving(false);
    if (result.ok) {
      setEditing(false);
      setError(null);
      onFeedback({ tone: "success", text: "Informações do grupo atualizadas." });
    } else {
      onFeedback({ tone: "error", text: "Ops. Não deu para salvar. Tente de novo." });
    }
  }

  return (
    <SettingsSection title="Informações">
      {editing ? (
        <form onSubmit={save} className="flex flex-col gap-4" noValidate>
          <TextField label="Nome" value={name} onChange={(e) => setName(e.target.value)} error={error} maxLength={80} autoFocus />
          <TextField label="Tagline" value={tagline} onChange={(e) => setTagline(e.target.value)} maxLength={80} hint="Opcional." />
          <div className="flex justify-end gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditing(false);
                setName(group.name);
                setTagline(group.tagline ?? "");
                setError(null);
              }}
            >
              Cancelar
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              Salvar
            </Button>
          </div>
        </form>
      ) : (
        <>
          <SettingsField label="Nome" value={group.name} />
          <SettingsField label="Tagline" value={group.tagline ?? <span className="text-fg-muted">Sem tagline</span>} />
          <SettingsField
            label="Visibilidade"
            value={
              <span className="inline-flex items-center gap-1.5">
                <Lock aria-hidden size={14} /> Privado · só entra por convite
              </span>
            }
          />
          <SettingsField label="Data inicial" value={formatDayLong(group.startDate)} />
          {admin ? (
            <div className="mt-3 flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                Editar
              </Button>
            </div>
          ) : null}
        </>
      )}
    </SettingsSection>
  );
}

/** Tamanho do chart: definido na criação, somente leitura. */
export function ChartFormatCard({ group }: { group: Group }) {
  return (
    <SettingsSection title="Formato do chart" description="Quantos itens o chart do grupo exibe. Definido na criação; a pontuação não muda.">
      <ul className="grid grid-cols-3 gap-3">
        {CHART_SIZES.map((size) => {
          const active = size === group.chartSize;
          return (
            <li
              key={size}
              aria-current={active ? "true" : undefined}
              className={cn(
                "flex flex-col items-center justify-center rounded-2xl px-2 py-5 text-center",
                active ? "border-2 border-primary-500 bg-surface-strong" : "border border-fg-muted/40 text-fg-muted/70",
              )}
            >
              {active ? <span className="text-xs font-bold tracking-wide text-secondary-500 uppercase">Ativo</span> : null}
              <span className="text-[1.75rem] leading-tight font-extrabold sm:text-[2.25rem]">Top {size}</span>
            </li>
          );
        })}
      </ul>
    </SettingsSection>
  );
}
