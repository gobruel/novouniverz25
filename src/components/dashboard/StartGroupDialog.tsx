"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { Group } from "@/domain/types";
import { groupService } from "@/services/groups";

/** Confirmação de "Iniciar grupo": a ação congela as semanas fechadas e não tem volta. */
export function StartGroupDialog({
  group,
  userId,
  memberCount,
  open,
  onClose,
  onStarted,
}: {
  group: Group;
  userId: string;
  memberCount: number;
  open: boolean;
  onClose: () => void;
  onStarted: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  async function start() {
    setLoading(true);
    setError(false);
    const result = await groupService.startGroup(group.id, userId);
    setLoading(false);
    if (result.ok) onStarted();
    else setError(true);
  }

  return (
    <Modal open={open} onClose={onClose} title="Iniciar grupo?">
      <div className="space-y-3 text-body3 text-fg/90">
        <p>
          O grupo tem <b>{memberCount === 1 ? "1 membro" : `${memberCount} membros`}</b>. Confira se todo mundo já
          entrou.
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-fg-muted">
          <li>As semanas fechadas ficam congeladas e não são mais recalculadas.</li>
          <li>Quem entrar depois passa a contar a partir da próxima semana inteira.</li>
          <li>A política do grupo não pode mais ser alterada.</li>
        </ul>
        <p className="font-bold text-fg">Esta ação não pode ser desfeita.</p>
      </div>
      {error ? (
        <Alert tone="error" className="mt-4">
          Só o administrador pode iniciar um grupo em rascunho.
        </Alert>
      ) : null}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Cancelar
        </Button>
        <Button onClick={start} loading={loading}>
          Iniciar grupo
        </Button>
      </div>
    </Modal>
  );
}
