"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Camera, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { IconButton } from "@/components/ui/IconButton";
import { AVATAR_UPLOAD, removeAvatar, uploadAvatar } from "@/services/avatar-upload";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Modal";
import { TextField } from "@/components/ui/TextField";
import { PROFILE_LIMITS } from "@/domain/constants";
import type { User } from "@/domain/types";
import { profileService } from "@/services/profile";
import { SettingsField, SettingsSection } from "@/components/ui/SettingsCard";
import type { Feedback } from "@/components/ui/settings-feedback";

type InfoField = "name" | "handle" | "email";

const FIELD_LABEL: Record<InfoField, string> = { name: "Nome", handle: "Arroba", email: "E-mail" };

const FIELDS: InfoField[] = ["name", "handle", "email"];

/** Informações: cada campo tem o próprio "Editar". O e-mail troca depois do link de confirmação. */
export function InfoCard({ user, onFeedback }: { user: User; onFeedback: (f: Feedback) => void }) {
  const current: Record<InfoField, string> = { name: user.displayName, handle: user.handle, email: user.email ?? "" };
  const [editing, setEditing] = useState<InfoField | null>(null);
  const [value, setValue] = useState(current.name);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function edit(field: InfoField) {
    setEditing(field);
    setValue(current[field]);
    setError(null);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    if (editing === "email") {
      const result = await profileService.updateEmail(value);
      setSaving(false);
      if (!result.ok) return setError(result.error);
      setEditing(null);
      onFeedback({ tone: "success", text: `Enviamos um link de confirmação para ${result.email}.` });
      return;
    }
    const result = await profileService.updateProfile(user.id, {
      displayName: editing === "name" ? value : user.displayName,
      handle: editing === "handle" ? value : user.handle,
    });
    setSaving(false);
    if (!result.ok) return setError((editing === "name" ? result.errors.displayName : result.errors.handle) ?? "Confira o campo.");
    setEditing(null);
    onFeedback({ tone: "success", text: "Perfil atualizado." });
  }

  const shown: Record<InfoField, ReactNode> = {
    name: user.displayName,
    handle: `@${user.handle}`,
    email: user.email ?? <span className="text-fg-muted">Sem e-mail</span>,
  };
  const hint: Record<InfoField, string | undefined> = {
    name: undefined,
    handle: `De ${PROFILE_LIMITS.handleMin} a ${PROFILE_LIMITS.handleMax} caracteres: letras, números, ponto e sublinhado.`,
    email: "Vamos enviar um link de confirmação para o novo e-mail.",
  };

  return (
    <SettingsSection title="Informações">
      <PhotoField user={user} onFeedback={onFeedback} />
      <ul className="flex flex-col">
        {FIELDS.map((field) => (
          <li key={field}>
            {editing === field ? (
              <form onSubmit={save} className="flex flex-col gap-3 py-2" noValidate>
                <TextField
                  label={FIELD_LABEL[field]}
                  value={value}
                  onChange={(e) => {
                    setValue(e.target.value);
                    setError(null);
                  }}
                  error={error}
                  hint={hint[field]}
                  type={field === "email" ? "email" : "text"}
                  autoComplete={field === "email" ? "email" : field === "name" ? "nickname" : "username"}
                  maxLength={field === "name" ? PROFILE_LIMITS.displayNameMax : field === "handle" ? PROFILE_LIMITS.handleMax + 1 : 254}
                  leading={field === "handle" ? <span aria-hidden className="text-fg-muted">@</span> : undefined}
                  autoCapitalize={field === "name" ? undefined : "none"}
                  spellCheck={field === "name"}
                  autoFocus
                />
                <div className="flex justify-end gap-3">
                  <Button variant="ghost" size="sm" onClick={() => setEditing(null)}>
                    Cancelar
                  </Button>
                  <Button type="submit" size="sm" loading={saving}>
                    Salvar
                  </Button>
                </div>
              </form>
            ) : (
              <div className="flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <SettingsField label={FIELD_LABEL[field]} value={shown[field]} />
                </div>
                <button
                  type="button"
                  onClick={() => edit(field)}
                  aria-label={`Editar ${FIELD_LABEL[field].toLowerCase()}`}
                  className="mb-2 shrink-0 rounded-full px-2 py-1 text-label1 font-semibold text-secondary-500 hover:underline"
                >
                  Editar
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </SettingsSection>
  );
}

/** Foto: enviar uma imagem (recortada no centro e reduzida no navegador). */
function PhotoField({ user, onFeedback }: { user: User; onFeedback: (f: Feedback) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  async function remove() {
    setBusy(true);
    const r = await removeAvatar();
    setBusy(false);
    setConfirmRemove(false);
    onFeedback(r.ok ? { tone: "success", text: "Foto removida." } : { tone: "error", text: r.message });
  }

  /** Copia a foto atual do Last.fm (uma vez; não acompanha mudanças de lá). */
  async function useLastfm() {
    setBusy(true);
    const r = await profileService.useLastfmPhoto(true);
    setBusy(false);
    onFeedback(r.ok ? { tone: "success", text: "Foto do Last.fm aplicada ao seu perfil." } : { tone: "error", text: r.message });
  }

  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    const r = await uploadAvatar(file);
    setBusy(false);
    if (input.current) input.current.value = "";
    onFeedback(r.ok ? { tone: "success", text: "Foto atualizada." } : { tone: "error", text: r.message });
  }

  return (
    <div className="mb-4 flex items-center gap-4">
      <Avatar person={user} size="lg" className="size-16 shrink-0 text-lg ring-0" />
      <div className="flex min-w-0 flex-col items-start gap-1">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" loading={busy} icon={<Camera aria-hidden size={14} />} onClick={() => input.current?.click()}>
            {user.avatarUrl ? "Trocar foto" : "Enviar foto"}
          </Button>
          {user.avatarUrl ? (
            <IconButton size="sm" label="Remover foto" title="Remover foto" icon={<Trash2 size={16} />} disabled={busy} onClick={() => setConfirmRemove(true)} />
          ) : null}
        </div>
        {user.lastfm.status !== "disconnected" ? (
          <button type="button" onClick={useLastfm} disabled={busy} className="text-label2 font-semibold text-secondary-500 underline-offset-2 hover:underline disabled:opacity-60">
            Usar a foto do Last.fm
          </button>
        ) : null}
      </div>
      <ConfirmDialog
        open={confirmRemove}
        title="Remover a foto?"
        description="O perfil volta a mostrar a inicial do seu nome. Você pode enviar outra quando quiser."
        confirmLabel="Remover"
        cancelLabel="Cancelar"
        loading={busy}
        onConfirm={remove}
        onCancel={() => setConfirmRemove(false)}
      />
      <input ref={input} type="file" accept={AVATAR_UPLOAD.accept} className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => pick(e.target.files?.[0])} />
    </div>
  );
}
