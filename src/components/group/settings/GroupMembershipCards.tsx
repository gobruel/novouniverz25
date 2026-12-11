"use client";

import { useState } from "react";
import { StartGroupDialog } from "@/components/dashboard/StartGroupDialog";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Modal";
import { Switch } from "@/components/ui/Switch";
import { getUser, listActiveMembers } from "@/data/repository";
import { canStartGroup } from "@/domain/group-rules";
import type { Group } from "@/domain/types";
import { SettingsField, SettingsSection } from "@/components/ui/SettingsCard";
import { groupService } from "@/services/groups";
import type { Feedback } from "@/components/ui/settings-feedback";

export function EntriesCard({ group, userId, admin, onFeedback }: { group: Group; userId: string; admin: boolean; onFeedback: (f: Feedback) => void }) {
  const [saving, setSaving] = useState(false);
  const [startOpen, setStartOpen] = useState(false);
  const members = listActiveMembers(group);

  async function toggle(open: boolean) {
    setSaving(true);
    const result = await groupService.setEntriesOpen(group.id, open, userId);
    setSaving(false);
    onFeedback(
      result.ok
        ? { tone: "success", text: open ? "Entradas abertas: o convite volta a funcionar." : "Entradas fechadas: ninguém novo entra até você reabrir." }
        : { tone: "error", text: "Ops. Não deu para alterar as entradas." },
    );
  }

  return (
    <SettingsSection title="Política e entradas">
      <SettingsField
        label={group.status === "started" ? "Política (fixa desde o início)" : "Política"}
        value="Quem entra depois do início fica de fora do passado e conta a partir da próxima semana inteira."
      />
      <div className="mt-3 flex items-center justify-between gap-4 rounded-xl bg-surface px-4 py-3">
        <div>
          <p className="text-body3 font-bold">Aceitar novas entradas</p>
          <p className="text-label2 text-fg-muted">{group.entriesOpen ? "Abertas" : "Fechadas"} · a entrada ou saída de membros pode afetar os charts.</p>
        </div>
        <Switch
          label="Aceitar novas entradas"
          checked={group.entriesOpen}
          onChange={toggle}
          disabled={!admin || saving}
        />
      </div>
      {group.status === "draft" ? (
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-warning-500/50 bg-warning-950/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-body3 text-warning-200">
            <b className="text-warning-500">Grupo em rascunho.</b> Iniciar congela as semanas fechadas.
          </p>
          {canStartGroup(group, userId) ? (
            <Button size="sm" onClick={() => setStartOpen(true)}>
              Iniciar grupo
            </Button>
          ) : null}
        </div>
      ) : null}
      <StartGroupDialog
        group={group}
        userId={userId}
        memberCount={members.length}
        open={startOpen}
        onClose={() => setStartOpen(false)}
        onStarted={() => {
          setStartOpen(false);
          onFeedback({ tone: "success", text: "Grupo iniciado! As semanas fechadas agora estão congeladas." });
        }}
      />
    </SettingsSection>
  );
}

/** Transferência de administração. */
export function AdminCard({ group, userId, onFeedback }: { group: Group; userId: string; onFeedback: (f: Feedback) => void }) {
  const others = listActiveMembers(group).filter((u) => u.id !== userId && !u.removed);
  const [target, setTarget] = useState(others[0]?.id ?? "");
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const targetName = getUser(target)?.displayName ?? "";

  async function transfer() {
    setSaving(true);
    const result = await groupService.transferAdmin(group.id, target, userId);
    setSaving(false);
    setConfirm(false);
    onFeedback(
      result.ok
        ? { tone: "success", text: `${targetName} agora administra o grupo.` }
        : { tone: "error", text: "Ops. Não deu para transferir a administração." },
    );
  }

  return (
    <SettingsSection title="Administração" description="O grupo tem um administrador. Passe a função para outra pessoa antes de sair.">
      {others.length === 0 ? (
        <p className="text-body3 text-fg-muted">Ainda não há outros membros para assumir a administração.</p>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-label1">
            Novo administrador
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="h-12 rounded-xl border border-field-border bg-field px-3 text-body3"
            >
              {others.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.displayName}
                </option>
              ))}
            </select>
          </label>
          <Button variant="ghost" onClick={() => setConfirm(true)} disabled={!target}>
            Transferir
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={confirm}
        title="Transferir a administração?"
        description={`${targetName} passa a administrar o grupo e você vira membro comum.`}
        loading={saving}
        onConfirm={transfer}
        onCancel={() => setConfirm(false)}
      />
    </SettingsSection>
  );
}
