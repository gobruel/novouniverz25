"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Camera, Radio, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { IconButton } from "@/components/ui/IconButton";
import { AVATAR_UPLOAD, removeAvatar, uploadAvatar } from "@/services/avatar-upload";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { SyncStatus } from "@/components/ui/SyncStatus";
import { TextField } from "@/components/ui/TextField";
import { ACCOUNT_DELETION_DAYS, PROFILE_LIMITS } from "@/domain/constants";
import type { Group, User } from "@/domain/types";
import { DELETE_ACCOUNT_WORD, profileService } from "@/services/profile";
import { authService } from "@/services/auth";
import { LastfmReturnNotice, useLastfmReturn } from "@/components/ui/LastfmReturnNotice";
import { SettingsField, SettingsSection } from "@/components/ui/SettingsCard";
import { BlockedUsersCard } from "./BlockedUsersCard";
import { DataExportCard } from "./DataExportCard";
import { PersonalizationCard } from "./PersonalizationCard";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Switch } from "@/components/ui/Switch";
import { FRIEND_REQUEST_OPTIONS, GROUP_INVITE_OPTIONS } from "@/data/privacy-texts";
import { privacyOrDefault, type PrivacySettings } from "@/domain/privacy-rules";
import { cn } from "@/lib/cn";
import { privacyService } from "@/services/privacy";

type Feedback = { tone: "success" | "error"; text: string } | null;

/**
 * Configuração do perfil (perfil - configuração no Figma): Informações com "Editar"
 * por campo, Privacidade, Last.fm, Personalização e Zona de perigo.
 */
export function ProfileSettingsTab({ user, onDeleted }: { user: User; onDeleted: () => void }) {
  const [feedback, setFeedback] = useState<Feedback>(null);
  const lastfmReturn = useLastfmReturn();
  return (
    <div className="flex flex-col gap-6">
      {feedback ? <Alert tone={feedback.tone}>{feedback.text}</Alert> : <LastfmReturnNotice result={lastfmReturn} />}
      <div className="grid gap-6 lg:grid-cols-2">
        <InfoCard user={user} onFeedback={setFeedback} />
        <PrivacyCard user={user} />
      </div>
      <LastfmCard user={user} onFeedback={setFeedback} />
      <BlockedUsersCard />
      <DataExportCard user={user} />
      <PersonalizationCard user={user} />
      <DangerZone user={user} onDeleted={onDeleted} />
    </div>
  );
}

/**
 * Privacidade (regras › Social da Fase 3 › Privacidade do perfil): os 4 interruptores.
 * Cada mudança é gravada na hora; se falhar, volta ao que estava.
 */
function PrivacyCard({ user }: { user: User }) {
  const [value, setValue] = useState<PrivacySettings>(() => privacyOrDefault(user.privacy));
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  async function change(patch: Partial<PrivacySettings>) {
    const before = value;
    const next = { ...value, ...patch };
    setValue(next);
    setSaving(true);
    setStatus(null);
    const r = await privacyService.update(next);
    setSaving(false);
    if (r.ok) setStatus({ tone: "success", text: "Salvo." });
    else {
      setValue(before);
      setStatus({ tone: "error", text: "Não deu para salvar. Tente de novo." });
    }
  }

  return (
    <SettingsSection title="Privacidade" description="Quem divide um grupo com você ou é seu amigo vê o seu perfil completo. Seu top aparece nos charts dos seus grupos.">
      <div className="flex flex-col divide-y divide-white/10">
        <PrivacyRow
          title="Top 1 da semana na prévia"
          hint="Quem não é seu amigo nem divide um grupo (e quem visita sem conta) vê seu #1 de artista, música e álbum da última semana."
          control={<Switch label="Top 1 da semana na prévia" checked={value.showTopInPreview} disabled={saving} onChange={(v) => change({ showTopInPreview: v })} />}
        />
        <PrivacyRow
          title="Aparecer em “Dos seus grupos”"
          hint="Sugestões de amizade para quem divide um grupo com você."
          control={<Switch label="Aparecer em Dos seus grupos" checked={value.inSuggestions} disabled={saving} onChange={(v) => change({ inSuggestions: v })} />}
        />
        <PrivacyRow
          title="Quem pode pedir amizade"
          stacked
          control={
            <SegmentedControl
              label="Quem pode pedir amizade"
              size="sm"
              options={FRIEND_REQUEST_OPTIONS}
              value={value.friendRequests}
              onChange={(v) => v !== value.friendRequests && !saving && change({ friendRequests: v })}
            />
          }
        />
        <PrivacyRow
          title="Quem pode convidar para grupo"
          stacked
          control={
            <SegmentedControl
              label="Quem pode convidar para grupo"
              size="sm"
              options={GROUP_INVITE_OPTIONS}
              value={value.groupInvites}
              onChange={(v) => v !== value.groupInvites && !saving && change({ groupInvites: v })}
            />
          }
        />
      </div>
      <p role="status" className={cn("mt-3 min-h-5 text-label2", status?.tone === "error" ? "text-error-200" : "text-fg-muted")}>
        {saving ? "Salvando…" : (status?.text ?? "")}
      </p>
    </SettingsSection>
  );
}

function PrivacyRow({ title, hint, control, stacked }: { title: string; hint?: string; control: ReactNode; stacked?: boolean }) {
  return (
    <div className={cn("flex gap-4 py-3", stacked ? "flex-col items-start gap-2" : "items-center justify-between")}>
      <div className="min-w-0">
        <p className="text-body3 font-bold">{title}</p>
        {hint ? <p className="mt-0.5 text-label2 text-fg-muted">{hint}</p> : null}
      </div>
      {control}
    </div>
  );
}

type InfoField = "name" | "handle" | "email";

const FIELD_LABEL: Record<InfoField, string> = { name: "Nome", handle: "Arroba", email: "E-mail" };
const FIELDS: InfoField[] = ["name", "handle", "email"];

/** Informações: cada campo tem o próprio "Editar". O e-mail troca depois do link de confirmação. */
function InfoCard({ user, onFeedback }: { user: User; onFeedback: (f: Feedback) => void }) {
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

/** Last.fm: conectar por autorização, desconectar, reconectar e "Tentar novamente". */
function LastfmCard({ user, onFeedback }: { user: User; onFeedback: (f: Feedback) => void }) {
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const lastfm = user.lastfm;

  async function connect() {
    setBusy(true);
    const result = await authService.connectLastfm();
    setBusy(false);
    onFeedback(
      result.ok
        ? { tone: "success", text: "Last.fm conectado. Seu histórico entrou na fila de sincronização." }
        : { tone: "error", text: "Ops. Não conseguimos falar com o Last.fm. Tente novamente." },
    );
  }

  async function disconnect() {
    setBusy(true);
    await profileService.disconnectLastfm();
    setBusy(false);
    setConfirmOpen(false);
    onFeedback({ tone: "success", text: "Last.fm desconectado. A sincronização parou." });
  }

  async function retry() {
    setBusy(true);
    const r = await profileService.retrySync();
    setBusy(false);
    if (!r.ok) onFeedback({ tone: "error", text: r.message });
  }

  return (
    <SettingsSection title="Last.fm" description="A conexão é feita por autorização no próprio Last.fm.">
      {lastfm.status === "disconnected" ? (
        <div className="flex flex-col items-start gap-4">
          <p className="flex items-start gap-2 text-body3 text-fg/90">
            <Radio aria-hidden size={18} className="mt-0.5 shrink-0 text-primary-200" />
            Sem a conexão, seus plays não entram no seu chart nem nos charts dos seus grupos.
          </p>
          <Button onClick={connect} loading={busy}>
            Conectar Last.fm
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <SettingsField label="Conta" value={lastfm.username} />
          <SyncStatus connection={lastfm} onRetry={retry} retryDisabled={busy} />
          <div className="flex flex-wrap justify-end gap-3">
            {lastfm.status === "error" && lastfm.failure === "permanent" ? (
              <Button size="sm" onClick={connect} loading={busy}>
                Reconectar
              </Button>
            ) : null}
            <Button variant="outline" size="sm" onClick={() => setConfirmOpen(true)} disabled={busy}>
              Desconectar
            </Button>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={confirmOpen}
        description="A sincronização para. As semanas que já fecharam continuam como estão, e você pode conectar de novo depois."
        confirmLabel="Desconectar"
        cancelLabel="Cancelar"
        loading={busy}
        onConfirm={disconnect}
        onCancel={() => setConfirmOpen(false)}
      />
    </SettingsSection>
  );
}

/** Excluir conta: confirmação forte (digitar a palavra) e aviso dos 30 dias. */
function DangerZone({ user, onDeleted }: { user: User; onDeleted: () => void }) {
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
          <h2 className="text-h4 text-error-500">Zona de perigo</h2>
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
