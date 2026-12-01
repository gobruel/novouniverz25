"use client";

import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import { Modal } from "@/components/ui/Modal";
import { ALMANAC_RECORDS } from "@/data/almanac";
import { FEED_ERROR_TEXT, POST_HINT } from "@/data/feed-texts";
import type { AlmanacRecordId } from "@/domain/almanac";
import { FEED_LIMITS } from "@/domain/constants";
import { validateText } from "@/domain/feed-rules";
import type { Category, Group, MusicItem } from "@/domain/types";
import { feedService } from "@/services/feed";

export interface AlmanacShareTarget {
  record: AlmanacRecordId;
  category: Category;
  item: MusicItem;
}

/** Compartilhar um item do Almanaque no Feed (anexo "almanac", 01/12/2026). */
export function AlmanacShareDialog({ group, target, onClose }: { group: Group; target: AlmanacShareTarget | null; onClose: () => void }) {
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const record = target ? ALMANAC_RECORDS.find((r) => r.id === target.record) : undefined;

  function close() {
    setBody("");
    setError(null);
    setDone(false);
    onClose();
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!target) return;
    const invalid = validateText(body, FEED_LIMITS.postMax);
    if (invalid) return setError(FEED_ERROR_TEXT[invalid]);
    setBusy(true);
    setError(null);
    const r = await feedService.createPost(group.id, body, { kind: "almanac", record: target.record, category: target.category, itemId: target.item.id });
    setBusy(false);
    if (r.ok) setDone(true);
    else setError(FEED_ERROR_TEXT[r.error]);
  }

  return (
    <Modal open={target !== null} onClose={close} title="Compartilhar no Feed">
      {target ? (
        done ? (
          <div className="flex flex-col gap-4">
            <Alert tone="success">Publicado no Feed do grupo.</Alert>
            <div className="flex justify-end">
              <Button size="sm" onClick={close}>
                Fechar
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="flex flex-col gap-4">
            <div className="flex items-center gap-3 rounded-card bg-surface p-3">
              <CoverImage src={target.item.imageUrl} alt="" category={target.category} className="size-12 shrink-0 rounded-md" />
              <span className="min-w-0">
                <span className="block truncate text-label1 font-bold">{target.item.name}</span>
                <span className="block truncate font-mono text-xs text-fg-muted">{record?.title}</span>
              </span>
            </div>
            <label className="flex flex-col gap-1.5 text-label1">
              Mensagem
              <textarea
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  setError(null);
                }}
                maxLength={FEED_LIMITS.postMax}
                rows={3}
                placeholder="Escreva algo para o grupo"
                className="block w-full resize-none rounded-xl border border-neutral-700 bg-field px-4 py-2.5 text-body3 text-fg placeholder:text-neutral-500 focus:border-secondary-500"
              />
              <span className="text-xs font-normal text-fg-muted">{POST_HINT}</span>
            </label>
            {error ? <Alert tone="error">{error}</Alert> : null}
            <div className="flex justify-end gap-2.5">
              <Button type="button" variant="ghost" size="sm" onClick={close}>
                Cancelar
              </Button>
              <Button type="submit" size="sm" loading={busy}>
                Publicar
              </Button>
            </div>
          </form>
        )
      ) : null}
    </Modal>
  );
}
