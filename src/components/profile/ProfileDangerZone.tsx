"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { TextField } from "@/components/ui/TextField";
import { ACCOUNT_DELETION_DAYS } from "@/domain/constants";
import type { Group, User } from "@/domain/types";
import { DELETE_ACCOUNT_WORD, profileService } from "@/services/profile";

/** Excluir conta: confirmação forte (digitar a palavra) e aviso dos 30 dias. */
export function DangerZone({ user, onDeleted }: { user: User; onDeleted: () => void }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [blocking, setBlocking] = useState<Group[]>([]);
  const [busy, setBusy] = useState(false);

  async function remove(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const result = await profileService.deleteAccount(user.id, typed);
    setBusy(false);
    if (result.ok) {
      setOpen(false);
      onDeleted();
    } else if (result.error === "confirmation") {
      setError(`Digite ${DELETE_ACCOUNT_WORD} para confirmar.`);
    } else {
      setBlocking(result.groups);
    }
  }

  return (
    <section aria-label="Zona de perigo" className="rounded-card border-2 border-error-500 bg-bg p-6 sm:p-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-h4 text-error-400">Zona de perigo</h2>
          <p className="mt-1 text-body3 text-fg/90">Esta ação não pode ser desfeita. Seu perfil vai virar pó!</p>
        </div>
        <Button
          variant="danger"
          onClick={() => {
            setTyped("");
            setError(null);
            setBlocking([]);
            setOpen(true);
          }}
        >
          Apagar este perfil
        </Button>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Você tem certeza disso?" tone="danger">
        <form onSubmit={remove} className="flex flex-col gap-4" noValidate>
          <ul className="list-disc space-y-1 pl-5 text-body3 text-fg/90">
            <li>Você sai de todos os grupos. As semanas fechadas ficam como estão e mostram &quot;Usuário removido&quot;.</li>
            <li>Seus dados pessoais são apagados em até {ACCOUNT_DELETION_DAYS} dias.</li>
            <li>Grupos em que você é a única pessoa são apagados junto.</li>
          </ul>
          {blocking.length > 0 ? (
            <Alert tone="warning">
              Antes, passe a administração destes grupos para outra pessoa:{" "}
              {blocking.map((g, i) => (
                <span key={g.id}>
                  {i > 0 ? ", " : ""}
                  <Link href={`/grupo/${g.slug}?aba=configuracao`} className="font-bold underline">
                    {g.name}
                  </Link>
                </span>
              ))}
              .
            </Alert>
          ) : null}
          <TextField
            label={`Digite ${DELETE_ACCOUNT_WORD} para confirmar`}
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value);
              setError(null);
            }}
            error={error}
            autoComplete="off"
          />
          <div className="mt-2 flex justify-center gap-6">
            <Button variant="danger" size="lg" type="submit" loading={busy}>
              Excluir conta
            </Button>
            <Button variant="ghost" size="lg" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
