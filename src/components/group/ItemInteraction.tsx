import { Plus, X } from "lucide-react";
import type { ItemInteractionView } from "@/data/interactions";
import { formatDateTime } from "@/lib/format";

/**
 * Painel "Interação" do item (interação item - chat.jpeg): reações e comentários.
 * Na Parte A é só visual: reagir e enviar ficam desabilitados (Fase 3).
 */
export function ItemInteraction({ id, interaction, onClose }: { id: string; interaction: ItemInteractionView; onClose: () => void }) {
  const { reactions, comments } = interaction;
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="mt-6">
      <div className="flex items-center justify-between gap-4">
        <h4 id={`${id}-titulo`} className="text-label2 font-bold tracking-[0.2em] text-fg-muted uppercase">
          Interação
        </h4>
        <button
          type="button"
          onClick={onClose}
          className="-my-1 inline-flex items-center gap-2 rounded-full px-2 py-1 text-label2 tracking-wide uppercase text-fg/90 hover:text-fg"
        >
          Fechar <X aria-hidden size={14} />
        </button>
      </div>

      <ul aria-label="Reações" className="mt-4 flex flex-wrap gap-2">
        {reactions.map((r) => (
          <li key={r.emoji}>
            <span className="inline-flex h-9 items-center gap-2 rounded-full border border-fg-muted/40 px-3.5 text-label1 font-bold tabular-nums">
              <span aria-hidden>{r.emoji}</span>
              {r.count}
              <span className="sr-only">
                {r.count === 1 ? "reação" : "reações"} de {r.label}
              </span>
            </span>
          </li>
        ))}
        <li>
          <button
            type="button"
            disabled
            title="Reagir (em breve)"
            aria-label="Reagir (em breve)"
            className="inline-flex size-9 items-center justify-center rounded-full border border-fg-muted/40 text-fg-muted disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus aria-hidden size={16} />
          </button>
        </li>
      </ul>

      {comments.length > 0 ? (
        <ul aria-label="Comentários" className="mt-5 flex flex-col gap-2.5">
          {comments.map((c) => (
            <li key={c.id} className="text-body3 break-words">
              <span className="font-bold text-primary-200">
                {c.user && !c.user.removed ? `@${c.user.handle}` : "Usuário removido"}
              </span>{" "}
              {c.text}
              <span className="sr-only"> ({formatDateTime(c.createdAt)})</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 text-body3 text-fg-muted">Ninguém comentou este item ainda.</p>
      )}

      <form className="mt-5 flex items-center gap-3" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor={`${id}-comentario`} className="sr-only">
          Adicionar um comentário
        </label>
        <input
          id={`${id}-comentario`}
          disabled
          placeholder="Comentários chegam numa próxima fase"
          className="h-11 min-w-0 flex-1 rounded-full border border-fg-muted/40 bg-transparent px-5 text-body3 placeholder:text-fg-muted disabled:cursor-not-allowed"
        />
        <button
          type="submit"
          disabled
          className="h-11 shrink-0 rounded-full bg-secondary-500 px-6 text-label1 font-medium text-neutral-950 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Enviar
        </button>
      </form>
    </section>
  );
}
