"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Spinner";
import { ConfirmDialog } from "@/components/ui/Modal";
import { ReportDialog } from "@/components/profile/PersonMenu";
import { useItemInteraction, type ItemComment } from "@/data/feed";
import { getCurrentUserId, getGroup } from "@/data/repository";
import { FEED_LIMITS } from "@/domain/constants";
import { canDelete, canEdit, validateText } from "@/domain/feed-rules";
import { isAdmin } from "@/domain/group-rules";
import { formatDateTime } from "@/lib/format";
import { feedService, type ItemRef } from "@/services/feed";
import { FEED_ERROR_TEXT } from "@/data/feed-texts";
import { MentionText } from "./MentionText";
import { ReactionBar } from "./ReactionBar";

/**
 * Painel "Interação" do item (interação item - chat.jpeg): reações e comentários
 * do item naquela semana. Só membros ativos; até 280 caracteres; o autor edita e
 * apaga; o administrador apaga qualquer um (regras › Social da Fase 3).
 */
export function ItemInteraction({ id, itemRef, itemName, onClose }: { id: string; itemRef: ItemRef; itemName: string; onClose: () => void }) {
  const state = useItemInteraction(itemRef.groupId, itemRef.weekId, itemRef.category, itemRef.itemId, itemRef.period);
  const viewerId = getCurrentUserId() ?? "";
  const group = getGroup(itemRef.groupId);
  const viewerIsAdmin = group ? isAdmin(group, viewerId) : false;

  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="mt-6">
      <div className="flex items-center justify-between gap-4">
        <h4 id={`${id}-titulo`} className="text-label2 font-bold tracking-[0.2em] text-fg-muted uppercase">
          Interação
        </h4>
        <button
          type="button"
          onClick={onClose}
          className="-my-1 inline-flex items-center gap-2 rounded-full px-2 py-1 text-label2 tracking-wide text-fg/90 uppercase hover:text-fg"
        >
          Fechar <X aria-hidden size={14} />
        </button>
      </div>

      {state.status === "loading" ? (
        <div aria-busy="true" className="mt-4 flex flex-col gap-3">
          <span className="sr-only">Carregando a interação…</span>
          <Skeleton className="h-9 w-40 rounded-full" />
          <Skeleton className="h-5 w-3/4" />
        </div>
      ) : state.status === "error" ? (
        <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 text-body3 text-fg-muted">
          Não deu para carregar as reações e os comentários.
          <Button size="sm" variant="ghost" onClick={state.retry}>
            Tentar de novo
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-4">
            <ReactionBar reactions={state.data.reactions} label={`de ${itemName}`} onToggle={(emoji) => void feedService.reactItem(itemRef, emoji)} />
          </div>
          {state.data.comments.length > 0 ? (
            <ul aria-label="Comentários" className="mt-5 flex flex-col gap-2">
              {state.data.comments.map((c) => (
                <CommentRow key={c.id} c={c} itemRef={itemRef} viewerId={viewerId} viewerIsAdmin={viewerIsAdmin} />
              ))}
            </ul>
          ) : (
            <p className="mt-5 text-body3 text-fg-muted">Ninguém comentou este item ainda.</p>
          )}
        </>
      )}

      <CommentForm id={id} itemRef={itemRef} />
    </section>
  );
}

function CommentForm({ id, itemRef }: { id: string; itemRef: ItemRef }) {
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const invalid = validateText(body, FEED_LIMITS.commentMax);
    if (invalid) {
      setError(FEED_ERROR_TEXT[invalid]);
      return;
    }
    setBusy(true);
    setError(null);
    const r = await feedService.comment(itemRef, body);
    setBusy(false);
    if (r.ok) setBody("");
    else setError(FEED_ERROR_TEXT[r.error]);
  }

  return (
    <form className="mt-5" onSubmit={submit} noValidate>
      <div className="flex items-center gap-3">
        <label htmlFor={`${id}-comentario`} className="sr-only">
          Adicionar um comentário
        </label>
        <input
          id={`${id}-comentario`}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            setError(null);
          }}
          maxLength={FEED_LIMITS.commentMax}
          placeholder="Adicionar um comentário"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-erro` : undefined}
          className="h-11 min-w-0 flex-1 rounded-full border border-fg-muted/40 bg-transparent px-5 text-body3 placeholder:text-fg-muted focus:border-secondary-500"
        />
        <Button type="submit" loading={busy} className="shrink-0">
          Enviar
        </Button>
      </div>
      {error ? (
        <p id={`${id}-erro`} role="alert" className="mt-2 text-label2 text-error-200">
          {error}
        </p>
      ) : body.length >= FEED_LIMITS.commentMax ? (
        <p role="status" className="mt-2 text-right text-xs text-warning-500">
          Limite de {FEED_LIMITS.commentMax} caracteres
        </p>
      ) : null}
    </form>
  );
}

function CommentRow({ c, itemRef, viewerId, viewerIsAdmin }: { c: ItemComment; itemRef: ItemRef; viewerId: string; viewerIsAdmin: boolean }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(c.body);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const author = c.author.removed || !c.author.handle ? "Usuário removido" : `@${c.author.handle}`;
  const mine = canEdit(viewerId, c.author.id);

  async function save(e: FormEvent) {
    e.preventDefault();
    const invalid = validateText(draft, FEED_LIMITS.commentMax);
    if (invalid) return setError(FEED_ERROR_TEXT[invalid]);
    setBusy(true);
    const r = await feedService.editComment(itemRef, c.id, draft);
    setBusy(false);
    if (r.ok) setEditing(false);
    else setError(FEED_ERROR_TEXT[r.error]);
  }

  async function remove() {
    setBusy(true);
    const r = await feedService.deleteComment(itemRef, c.id);
    setBusy(false);
    setConfirmDelete(false);
    if (!r.ok) setError(FEED_ERROR_TEXT[r.error]);
  }

  return (
    <li className="group text-body3 break-words">
      {editing ? (
        <form onSubmit={save} noValidate className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor={`editar-${c.id}`}>
            Editar comentário
          </label>
          <input
            id={`editar-${c.id}`}
            // O botão "Editar" some ao abrir: o foco vai para o campo, e não se perde.
            autoFocus
            value={draft}
            maxLength={FEED_LIMITS.commentMax}
            onChange={(e) => setDraft(e.target.value)}
            className="h-10 min-w-0 flex-1 rounded-full border border-fg-muted/40 bg-transparent px-4 focus:border-secondary-500"
          />
          <Button size="sm" type="submit" loading={busy}>
            Salvar
          </Button>
          <Button size="sm" variant="ghost" type="button" onClick={() => setEditing(false)}>
            Cancelar
          </Button>
        </form>
      ) : (
        // Uma linha por pessoa; data, hora e ações aparecem ao passar o mouse
        // (sem mouse, as ações ficam visíveis; o leitor de tela sempre ouve a data).
        <div className="flex items-baseline gap-3">
          <p className="min-w-0 flex-1">
            <span className="font-bold text-primary-200">{author}</span> <MentionText body={c.body} />
            <span className="sr-only">
              {" "}
              · {formatDateTime(c.createdAt)}
              {c.editedAt ? " · editado" : ""}
            </span>
          </p>
          <CommentMeta>
            <span aria-hidden className="[@media(hover:none)]:hidden">
              {formatDateTime(c.createdAt)}
              {c.editedAt ? " · editado" : ""}
            </span>
        {mine && !editing ? (
          <button type="button" className="hover:text-fg" onClick={() => setEditing(true)}>
            Editar
          </button>
        ) : null}
        {canDelete(viewerId, c.author.id, viewerIsAdmin) ? (
          <button type="button" className="hover:text-fg" onClick={() => setConfirmDelete(true)}>
            Apagar
          </button>
        ) : null}
        {!mine && !c.author.removed ? (
          <button type="button" className="hover:text-fg" onClick={() => setReporting(true)}>
            Denunciar
          </button>
        ) : null}
          </CommentMeta>
        </div>
      )}
      {error ? (
        <p role="alert" className="mt-1 text-label2 text-error-200">
          {error}
        </p>
      ) : null}
      <ConfirmDialog
        open={confirmDelete}
        title="Apagar este comentário?"
        description="Não dá para desfazer."
        confirmLabel="Apagar"
        cancelLabel="Cancelar"
        loading={busy}
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
      <ReportDialog
        open={reporting}
        title="Denunciar comentário"
        sentText="Denúncia enviada. Obrigado por avisar; quem escreveu não fica sabendo quem denunciou."
        send={(reason, details) => feedService.report("comment", c.id, reason, details)}
        onClose={() => setReporting(false)}
      />
    </li>
  );
}

/** Data, hora e ações do comentário: escondidas até passar o mouse ou focar (visíveis em telas sem mouse). */
function CommentMeta({ children }: { children: ReactNode }) {
  return (
    <span className="flex shrink-0 flex-wrap items-baseline justify-end gap-x-3 font-mono text-xs text-fg-muted opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
      {children}
    </span>
  );
}
