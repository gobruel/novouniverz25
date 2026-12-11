"use client";

import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { TextField } from "@/components/ui/TextField";
import type { Group } from "@/domain/types";
import { groupService } from "@/services/groups";

export function DangerZone({ group, userId, admin, onLeft }: { group: Group; userId: string; admin: boolean; onLeft: () => void }) {
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function leave() {
    setBusy(true);
    const result = await groupService.leaveGroup(group.id, userId);
    setBusy(false);
    if (result.ok) onLeft();
    else {
      setLeaveOpen(false);
      setError(result.error === "admin-must-transfer" ? "Passe a administração para outra pessoa antes de sair." : "Ops. Não deu para sair do grupo.");
    }
  }

  async function remove(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const result = await groupService.deleteGroup(group.id, typed, userId);
    setBusy(false);
    if (result.ok) onLeft();
    else setError(result.error === "name-mismatch" ? "O nome não confere." : "Ops. Não deu para apagar o grupo.");
  }

  return (
    <section aria-label="Zona de perigo" className="rounded-card border-2 border-error-500 bg-bg p-6 sm:p-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-h4 text-error-400">Zona de perigo</h2>
          <p className="mt-1 text-body3 text-fg/90">
            {admin
              ? "Apagar não pode ser desfeito. Seu grupo vai virar pó!"
              : "Ao sair, as semanas fechadas ficam como estão e você deixa de aparecer nas próximas."}
          </p>
          {admin ? (
            <p className="mt-1 text-label2 text-fg-muted">Para só sair, transfira a administração antes.</p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-3">
          {admin ? (
            <Button
              variant="danger"
              onClick={() => {
                setTyped("");
                setError(null);
                setDeleteOpen(true);
              }}
            >
              Apagar este grupo
            </Button>
          ) : (
            <Button variant="danger" onClick={() => setLeaveOpen(true)}>
              Sair do grupo
            </Button>
          )}
        </div>
      </div>
      {error && !deleteOpen ? (
        <Alert tone="error" className="mt-4">
          {error}
        </Alert>
      ) : null}

      <ConfirmDialog
        open={leaveOpen}
        description="A sua saída pode afetar os próximos charts do grupo. As semanas fechadas não mudam."
        confirmLabel="Sair"
        loading={busy}
        onConfirm={leave}
        onCancel={() => setLeaveOpen(false)}
      />

      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Você tem certeza disso?" tone="danger">
        <form onSubmit={remove} className="flex flex-col gap-4" noValidate>
          <p className="text-body3 text-fg/90">
            O grupo e todo o histórico de charts serão apagados para todos os membros, que vão receber um aviso. Esta
            ação não pode ser desfeita.
          </p>
          <TextField
            label={`Digite o nome do grupo para confirmar: ${group.name}`}
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value);
              setError(null);
            }}
            error={error}
            autoComplete="off"
          />
          <div className="mt-2 flex justify-center gap-6">
            <Button type="submit" variant="danger" size="lg" loading={busy} disabled={typed.trim() !== group.name.trim()}>
              Apagar
            </Button>
            <Button variant="ghost" size="lg" onClick={() => setDeleteOpen(false)}>
              Não
            </Button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
