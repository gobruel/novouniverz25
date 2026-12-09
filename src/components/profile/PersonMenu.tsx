"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Ban, Check, ChevronDown, Flag, MoreHorizontal, UserMinus } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { Popover } from "@/components/ui/Popover";
import { REPORT_REASONS, type ReportReason } from "@/data/report-reasons";
import { REPORT_LIMITS } from "@/domain/constants";
import type { BlockStatus } from "@/domain/social-rules";
import { cn } from "@/lib/cn";
import { socialService } from "@/services/social";

type Dialog = "unfriend" | "block" | "report" | null;

/**
 * Menu de uma pessoa (regras › Amizade e perfil; Social da Fase 3): no botão
 * "Amigos" (amigos) ou em "Mais opções" (os demais). Desfazer amizade, Bloquear
 * e Denunciar, com confirmação. Nada disso avisa a outra pessoa.
 */
export function PersonMenu({
  targetId,
  name,
  isFriend,
  block,
  size = "md",
}: {
  targetId: string;
  name: string;
  isFriend: boolean;
  block: BlockStatus;
  size?: "sm" | "md";
}) {
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function pick(d: Exclude<Dialog, null>) {
    setOpen(false);
    setError(null);
    setDialog(d);
  }

  async function confirm(action: () => Promise<{ ok: boolean }>) {
    setBusy(true);
    const r = await action();
    setBusy(false);
    if (r.ok) setDialog(null);
    else setError("Não deu certo. Tente de novo em instantes.");
  }

  return (
    <>
      <Popover
        open={open}
        onOpenChange={setOpen}
        label={`Opções para ${name}`}
        width="w-60"
        trigger={(props) =>
          isFriend ? (
            <button
              type="button"
              {...props}
              aria-label={`Amigos. Opções para ${name}`}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border-2 border-secondary-500 font-medium text-secondary-500 transition-colors hover:bg-secondary-500/10",
                size === "sm" ? "h-8 px-4 text-[0.8125rem]" : "h-10 px-5 text-label1",
              )}
            >
              <Check aria-hidden size={16} /> Amigos <ChevronDown aria-hidden size={14} />
            </button>
          ) : (
            <button
              type="button"
              {...props}
              aria-label={`Mais opções para ${name}`}
              title="Mais opções"
              className={cn(
                "inline-flex shrink-0 items-center justify-center rounded-full border border-fg-muted/50 text-fg transition-colors hover:border-secondary-500 hover:text-secondary-500",
                size === "sm" ? "size-8" : "size-10",
              )}
            >
              <MoreHorizontal aria-hidden size={18} />
            </button>
          )
        }
      >
        <ul className="-m-3 flex flex-col">
          {isFriend ? (
            <MenuItem icon={<UserMinus size={16} />} onClick={() => pick("unfriend")}>
              Desfazer amizade
            </MenuItem>
          ) : null}
          {block !== "blocked" ? (
            <MenuItem icon={<Ban size={16} />} onClick={() => pick("block")}>
              Bloquear
            </MenuItem>
          ) : null}
          <MenuItem icon={<Flag size={16} />} onClick={() => pick("report")} danger>
            Denunciar
          </MenuItem>
        </ul>
      </Popover>

      <ConfirmDialog
        open={dialog === "unfriend"}
        title={`Desfazer a amizade com ${name}?`}
        description={
          <>
            <p>{name} não recebe aviso. Para voltar a ser amigos, é preciso um novo pedido.</p>
            {error ? <ErrorLine>{error}</ErrorLine> : null}
          </>
        }
        confirmLabel="Desfazer"
        cancelLabel="Cancelar"
        loading={busy}
        onConfirm={() => confirm(() => socialService.unfriend(targetId))}
        onCancel={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === "block"}
        title={`Bloquear ${name}?`}
        description={
          <>
            <p>
              A amizade e os pedidos entre vocês são desfeitos, e nenhum dos dois vê o perfil completo do outro nem pode mandar
              pedidos. {name} não recebe aviso.
            </p>
            <p className="mt-3">Se vocês dividem um grupo, o chart continua igual. Dá para desbloquear na Configuração do perfil.</p>
            {error ? <ErrorLine>{error}</ErrorLine> : null}
          </>
        }
        confirmLabel="Bloquear"
        cancelLabel="Cancelar"
        loading={busy}
        onConfirm={() => confirm(() => socialService.block(targetId))}
        onCancel={() => setDialog(null)}
      />
      <ReportDialog
        open={dialog === "report"}
        title={`Denunciar ${name}`}
        sentText={`Denúncia enviada. Obrigado por avisar; ${name} não fica sabendo quem denunciou.`}
        send={(reason, details) => socialService.report(targetId, reason, details)}
        onClose={() => setDialog(null)}
      />
    </>
  );
}

function MenuItem({ icon, onClick, danger, children }: { icon: ReactNode; onClick: () => void; danger?: boolean; children: ReactNode }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-label1 hover:bg-white/5",
          danger && "text-error-200",
        )}
      >
        <span aria-hidden className={danger ? "text-error-200" : "text-fg-muted"}>
          {icon}
        </span>
        {children}
      </button>
    </li>
  );
}

function ErrorLine({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mt-3 text-label2 text-error-200">
      {children}
    </p>
  );
}

const REPORT_ERRORS = {
  "too-many": "Você já mandou muitas denúncias hoje. Tente de novo amanhã.",
  "too-long": `O texto passa de ${REPORT_LIMITS.detailsMax} caracteres.`,
  invalid: "Não deu para enviar. Tente de novo em instantes.",
} as const;

/** Denúncia: motivo + texto opcional. Fica gravada para a moderação. */
/** Janela de denúncia (pessoa, comentário ou post): motivo da lista + texto opcional. */
export function ReportDialog({
  open,
  title,
  sentText,
  send,
  onClose,
}: {
  open: boolean;
  title: string;
  sentText: string;
  send: (reason: ReportReason, details: string) => Promise<{ ok: true } | { ok: false; error: keyof typeof REPORT_ERRORS }>;
  onClose: () => void;
}) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const groupId = useId();
  const detailsId = useId();

  function close() {
    onClose();
    // Limpa depois de fechar, para a próxima denúncia começar do zero.
    setReason(null);
    setDetails("");
    setState("idle");
    setError(null);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!reason) {
      setError("Escolha um motivo.");
      return;
    }
    setState("sending");
    setError(null);
    const r = await send(reason, details);
    if (r.ok) setState("sent");
    else {
      setState("idle");
      setError(REPORT_ERRORS[r.error]);
    }
  }

  return (
    <Modal open={open} onClose={close} title={title}>
      {state === "sent" ? (
        <div className="flex flex-col gap-6">
          <Alert tone="success">{sentText}</Alert>
          <Button onClick={close} className="self-end">
            Fechar
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <fieldset aria-describedby={error ? `${groupId}-erro` : undefined}>
            <legend className="text-label1">Motivo</legend>
            <div className="mt-3 flex flex-col gap-2">
              {REPORT_REASONS.map((r) => (
                <label key={r.code} className="flex cursor-pointer items-center gap-3 rounded-xl border border-field-border px-4 py-3 text-body3 has-[:checked]:border-secondary-500">
                  <input
                    type="radio"
                    name={groupId}
                    value={r.code}
                    checked={reason === r.code}
                    onChange={() => setReason(r.code)}
                    className="size-4 accent-secondary-500"
                  />
                  {r.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={detailsId} className="text-label1">
              Conte mais (opcional)
            </label>
            <textarea
              id={detailsId}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={REPORT_LIMITS.detailsMax}
              rows={3}
              className="rounded-xl border border-field-border bg-field px-4 py-3 text-body3 text-fg placeholder:text-neutral-500 focus:border-secondary-500"
            />
            <p className="text-right font-mono text-xs text-fg-muted">
              {details.length}/{REPORT_LIMITS.detailsMax}
            </p>
          </div>
          {error ? (
            <p id={`${groupId}-erro`} role="alert" className="text-label2 text-error-200">
              {error}
            </p>
          ) : null}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={close}>
              Cancelar
            </Button>
            <Button type="submit" loading={state === "sending"}>
              Enviar denúncia
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
