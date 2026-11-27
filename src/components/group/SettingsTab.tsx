"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Lock } from "lucide-react";
import { StartGroupDialog } from "@/components/dashboard/StartGroupDialog";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { Switch } from "@/components/ui/Switch";
import { TextField } from "@/components/ui/TextField";
import { getUser, listActiveMembers } from "@/data/repository";
import { CHART_SIZES } from "@/domain/constants";
import { canStartGroup, isAdmin } from "@/domain/group-rules";
import type { Group } from "@/domain/types";
import { cn } from "@/lib/cn";
import { formatDayLong } from "@/lib/format";
import { groupService } from "@/services/groups";

type Feedback = { tone: "success" | "error"; text: string } | null;

/**
 * Aba Configuração (grupo - configuração.jpeg + mapa-de-telas › Configuração).
 * Diferenças do Figma, pelas regras: o tamanho do chart é definido na criação
 * e não muda; todos os grupos são privados na v1.
 */
export function SettingsTab({ group, userId, onLeft }: { group: Group; userId: string; onLeft: () => void }) {
  const admin = isAdmin(group, userId);
  const [feedback, setFeedback] = useState<Feedback>(null);

  return (
    <div className="flex flex-col gap-6">
      {!admin ? (
        <Alert tone="info">Só o administrador altera as configurações. Você pode ver tudo e sair do grupo.</Alert>
      ) : null}
      {feedback ? <Alert tone={feedback.tone}>{feedback.text}</Alert> : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <InfoCard group={group} userId={userId} admin={admin} onFeedback={setFeedback} />
        <ChartFormatCard group={group} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <EntriesCard group={group} userId={userId} admin={admin} onFeedback={setFeedback} />
        {admin ? <AdminCard group={group} userId={userId} onFeedback={setFeedback} /> : null}
      </div>

      <DangerZone group={group} userId={userId} admin={admin} onLeft={onLeft} />
    </div>
  );
}

function Section({ title, description, children, className }: { title: string; description?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Card className={cn("p-6 sm:p-8", className)}>
      <h2 className="text-h4">{title}</h2>
      {description ? <p className="mt-1 text-label2 text-fg-muted">{description}</p> : null}
      <div className="mt-5">{children}</div>
    </Card>
  );
}

function Field({ label, value, action }: { label: string; value: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 py-2">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-wide text-fg-muted uppercase">{label}</p>
        <div className="mt-0.5 text-body3 break-words">{value}</div>
      </div>
      {action}
    </div>
  );
}

function InfoCard({ group, userId, admin, onFeedback }: { group: Group; userId: string; admin: boolean; onFeedback: (f: Feedback) => void }) {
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
    <Section title="Informações">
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
          <Field label="Nome" value={group.name} />
          <Field label="Tagline" value={group.tagline ?? <span className="text-fg-muted">Sem tagline</span>} />
          <Field
            label="Visibilidade"
            value={
              <span className="inline-flex items-center gap-1.5">
                <Lock aria-hidden size={14} /> Privado · só entra por convite
              </span>
            }
          />
          <Field label="Data inicial" value={formatDayLong(group.startDate)} />
          {admin ? (
            <div className="mt-3 flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                Editar
              </Button>
            </div>
          ) : null}
        </>
      )}
    </Section>
  );
}

/** Tamanho do chart: definido na criação, somente leitura. */
function ChartFormatCard({ group }: { group: Group }) {
  return (
    <Section title="Formato do chart" description="Quantos itens o chart do grupo exibe. Definido na criação; a pontuação não muda.">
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
              {active ? <span className="text-[10px] font-bold tracking-wide text-secondary-500 uppercase">Ativo</span> : null}
              <span className="font-display text-[1.75rem] leading-tight font-extrabold sm:text-[2.25rem]">Top {size}</span>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function EntriesCard({ group, userId, admin, onFeedback }: { group: Group; userId: string; admin: boolean; onFeedback: (f: Feedback) => void }) {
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
    <Section title="Política e entradas">
      <Field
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
    </Section>
  );
}

/** Transferência de administração. */
function AdminCard({ group, userId, onFeedback }: { group: Group; userId: string; onFeedback: (f: Feedback) => void }) {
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
    <Section title="Administração" description="O grupo tem um administrador. Passe a função para outra pessoa antes de sair.">
      {others.length === 0 ? (
        <p className="text-body3 text-fg-muted">Ainda não há outros membros para assumir a administração.</p>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-label1">
            Novo administrador
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="h-12 rounded-xl border border-neutral-700 bg-field px-3 text-body3"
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
    </Section>
  );
}

function DangerZone({ group, userId, admin, onLeft }: { group: Group; userId: string; admin: boolean; onLeft: () => void }) {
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
          <h2 className="font-display text-h4 text-error-500">Zona de perigo</h2>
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
