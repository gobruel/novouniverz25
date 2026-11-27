"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { Radio } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { SyncStatus } from "@/components/ui/SyncStatus";
import { Tag } from "@/components/ui/Tag";
import { TextField } from "@/components/ui/TextField";
import { ACCOUNT_DELETION_DAYS, PROFILE_LIMITS } from "@/domain/constants";
import type { Group, User } from "@/domain/types";
import { DELETE_ACCOUNT_WORD, profileService } from "@/services/profile";
import { connectLastfm } from "@/services/session";
import { LastfmReturnNotice, useLastfmReturn } from "@/components/ui/LastfmReturnNotice";
import { isSupabaseMode } from "@/lib/supabase";
import { useSyncPolling } from "@/data/use-sync-polling";

type Feedback = { tone: "success" | "error"; text: string } | null;

/**
 * Configuração do perfil (perfil - configuração no Figma): Informações com "Editar"
 * por campo, Privacidade, Last.fm, Personalização ("Em breve") e Zona de perigo.
 */
export function ProfileSettingsTab({ user, startEditing, onDeleted }: { user: User; startEditing: boolean; onDeleted: () => void }) {
  const [feedback, setFeedback] = useState<Feedback>(null);
  const lastfmReturn = useLastfmReturn();
  return (
    <div className="flex flex-col gap-6">
      {feedback ? <Alert tone={feedback.tone}>{feedback.text}</Alert> : <LastfmReturnNotice result={lastfmReturn} />}
      <div className="grid gap-6 lg:grid-cols-2">
        <InfoCard user={user} startEditing={startEditing} onFeedback={setFeedback} />
        <PrivacyCard />
      </div>
      <LastfmCard user={user} onFeedback={setFeedback} />
      <Card className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="opacity-50">
          <h2 className="text-h4">Personalização</h2>
          <p className="mt-1 text-label2">Troca de avatares, cores, estilo…</p>
        </div>
        <Tag tone="neutral" className="self-start px-5 py-2 sm:self-auto">
          Em breve
        </Tag>
      </Card>
      <DangerZone user={user} onDeleted={onDeleted} />
    </div>
  );
}

/** Privacidade: explica o que os outros veem. As opções chegam na Fase 3. */
function PrivacyCard() {
  return (
    <Section title="Privacidade" description="Configurações de privacidade e segurança">
      <ul className="flex list-disc flex-col gap-2 pl-5 text-body3 text-fg/90">
        <li>Quem divide um grupo com você ou é seu amigo vê o seu perfil completo.</li>
        <li>Os outros veem só seu nome, seu @ e o botão de amizade.</li>
        <li>Seu top aparece nos charts dos grupos em que você participa.</li>
      </ul>
      <p className="mt-4 flex items-center gap-2 text-label2 text-fg-muted">
        <Tag tone="neutral" className="px-2 py-0.5 text-[10px]">
          Em breve
        </Tag>
        Escolher quem vê o seu perfil.
      </p>
    </Section>
  );
}

function Section({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <Card className="p-6 sm:p-8">
      <h2 className="text-h4">{title}</h2>
      {description ? <p className="mt-1 text-label2 text-fg-muted">{description}</p> : null}
      <div className="mt-5">{children}</div>
    </Card>
  );
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="py-2">
      <p className="text-[11px] font-semibold tracking-wide text-fg-muted uppercase">{label}</p>
      <div className="mt-0.5 text-body3 break-words">{value}</div>
    </div>
  );
}

type InfoField = "name" | "handle" | "email";

const FIELD_LABEL: Record<InfoField, string> = { name: "Nome", handle: "Arroba", email: "E-mail" };
const FIELDS: InfoField[] = ["name", "handle", "email"];

/** Informações: cada campo tem o próprio "Editar". O e-mail é simulado (decidido em 26/11/2026). */
function InfoCard({ user, startEditing, onFeedback }: { user: User; startEditing: boolean; onFeedback: (f: Feedback) => void }) {
  const current: Record<InfoField, string> = { name: user.displayName, handle: user.handle, email: user.email ?? "" };
  const [editing, setEditing] = useState<InfoField | null>(startEditing ? "name" : null);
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
      const result = await profileService.updateEmail(user.id, value);
      setSaving(false);
      if (!result.ok) return setError(result.error);
      setEditing(null);
      onFeedback({ tone: "success", text: `Enviamos um link de confirmação para ${result.email} (simulado).` });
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
    <Section title="Informações">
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
                  <Field label={FIELD_LABEL[field]} value={shown[field]} />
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
    </Section>
  );
}

/** Last.fm: conectar por autorização, desconectar, reconectar e "Tentar novamente". */
function LastfmCard({ user, onFeedback }: { user: User; onFeedback: (f: Feedback) => void }) {
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const lastfm = user.lastfm;
  useSyncPolling(lastfm);

  async function connect() {
    setBusy(true);
    const result = await connectLastfm(user.id);
    setBusy(false);
    onFeedback(
      result.ok
        ? { tone: "success", text: "Last.fm conectado. Seu histórico entrou na fila de sincronização." }
        : { tone: "error", text: "Ops. Não conseguimos falar com o Last.fm. Tente novamente." },
    );
  }

  async function disconnect() {
    setBusy(true);
    await profileService.disconnectLastfm(user.id);
    setBusy(false);
    setConfirmOpen(false);
    onFeedback({ tone: "success", text: "Last.fm desconectado. A sincronização parou." });
  }

  async function retry() {
    setBusy(true);
    const r = await profileService.retrySync(user.id);
    setBusy(false);
    if (!r.ok) onFeedback({ tone: "error", text: r.message });
  }

  /** Copia a foto atual do Last.fm (uma vez; não acompanha mudanças de lá). */
  async function usePhoto() {
    setBusy(true);
    const ok = await profileService.useLastfmPhoto(user.id, true);
    setBusy(false);
    onFeedback(
      ok
        ? { tone: "success", text: "Foto do Last.fm aplicada ao seu perfil." }
        : { tone: "error", text: "Não conseguimos buscar a foto no Last.fm. Tente de novo." },
    );
  }

  return (
    <Section title="Last.fm" description="A conexão é feita por autorização no próprio Last.fm.">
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
          <Field label="Conta" value={lastfm.username} />
          <SyncStatus connection={lastfm} onRetry={retry} retryDisabled={busy} />
          <div className="flex flex-wrap justify-end gap-3">
            {lastfm.status === "error" && lastfm.failure === "permanent" ? (
              <Button size="sm" onClick={connect} loading={busy}>
                Reconectar
              </Button>
            ) : null}
            {isSupabaseMode ? (
              <Button variant="outline" size="sm" onClick={usePhoto} disabled={busy}>
                Usar a foto do Last.fm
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
    </Section>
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
          <h2 className="font-display text-h4 text-error-500">Zona de perigo</h2>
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
