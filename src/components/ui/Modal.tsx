"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "./Button";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  tone?: "default" | "danger";
  hideTitle?: boolean;
  className?: string;
}

/** Modal baseado em <dialog>: foco preso, Esc fecha, fundo inerte. */
export function Modal({ open, onClose, title, children, tone = "default", hideTitle, className }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={cn(
        "m-auto w-[calc(100%-2rem)] max-w-lg rounded-[2rem] border-2 bg-bg p-8 text-fg backdrop:bg-black/70",
        tone === "danger" ? "border-error-500" : "border-primary-700",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <h2
          id={titleId}
          className={cn("text-h4", tone === "danger" && "text-error-400", hideTitle && "sr-only")}
        >
          {title}
        </h2>
        {tone === "default" ? (
          <button type="button" onClick={onClose} aria-label="Fechar" className="text-fg-muted hover:text-fg">
            <X size={22} />
          </button>
        ) : null}
      </div>
      <div className="mt-4">{children}</div>
    </dialog>
  );
}

interface ConfirmProps {
  open: boolean;
  title?: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Confirmação de ação destrutiva (estados de interface.jpeg). */
export function ConfirmDialog({
  open,
  title = "Você tem certeza disso?",
  description,
  confirmLabel = "Sim",
  cancelLabel = "Não",
  loading,
  onConfirm,
  onCancel,
}: ConfirmProps) {
  return (
    <Modal open={open} onClose={onCancel} title={title} tone="danger" className="text-center">
      {description ? <div className="text-body3 text-fg-muted">{description}</div> : null}
      <div className="mt-8 flex justify-center gap-6">
        <Button variant="danger" size="lg" onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
        <Button variant="ghost" size="lg" onClick={onCancel} autoFocus>
          {cancelLabel}
        </Button>
      </div>
    </Modal>
  );
}
