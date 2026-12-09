"use client";

import { useState, type FormEvent } from "react";
import { Disc3, Link2, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import { Modal } from "@/components/ui/Modal";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { TextField } from "@/components/ui/TextField";
import { CATEGORY_LABEL, CATEGORY_OPTIONS } from "@/data/categories";
import { FEED_ERROR_TEXT, POST_HINT } from "@/data/feed-texts";
import { groupWeeks, readGroupWeek } from "@/data/group-chart";
import { ALMANAC_RECORDS, groupAlmanacSource, readAlmanac } from "@/data/almanac";
import type { AlmanacRecordId } from "@/domain/almanac";
import { FEED_LIMITS } from "@/domain/constants";
import { parseSpotifyUrl, validateText } from "@/domain/feed-rules";
import type { Category, Group, User } from "@/domain/types";
import { formatWeekRange } from "@/lib/format";
import { feedService, type NewAttachment } from "@/services/feed";

type Picked =
  | { kind: "item"; weekId: string; weekLabel: string; category: Category; itemId: string; name: string; artistName?: string; imageUrl?: string | null }
  | { kind: "almanac"; record: AlmanacRecordId; weekLabel: string; category: Category; itemId: string; name: string; artistName?: string; imageUrl?: string | null };

/**
 * "Escrever um comentário" no topo do Feed (grupo - feed.jpeg): texto até 500
 * caracteres e, opcionalmente, UM anexo: um item de uma semana do chart ou um link do Spotify.
 */
export function PostComposer({ group, viewer }: { group: Group; viewer: User }) {
  const [body, setBody] = useState("");
  const [item, setItem] = useState<Picked | null>(null);
  const [spotify, setSpotify] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [pickingAlmanac, setPickingAlmanac] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const invalid = validateText(body, FEED_LIMITS.postMax);
    if (invalid) return setError(FEED_ERROR_TEXT[invalid]);
    let attachment: NewAttachment = null;
    if (item?.kind === "almanac") attachment = { kind: "almanac", record: item.record, category: item.category, itemId: item.itemId };
    else if (item) attachment = { kind: "item", weekId: item.weekId, category: item.category, itemId: item.itemId };
    else if (spotify !== null) {
      const parsed = parseSpotifyUrl(spotify);
      if (!parsed) return setError(FEED_ERROR_TEXT["invalid-spotify"]);
      attachment = { kind: "spotify", url: parsed.url };
    }
    setBusy(true);
    setError(null);
    const r = await feedService.createPost(group.id, body, attachment);
    setBusy(false);
    if (r.ok) {
      setBody("");
      setItem(null);
      setSpotify(null);
    } else setError(FEED_ERROR_TEXT[r.error]);
  }

  return (
    <form onSubmit={submit} noValidate className="flex gap-3 sm:gap-4">
      <Avatar person={viewer} size="md" className="hidden sm:flex" />
      <div className="min-w-0 flex-1">
        <label htmlFor="novo-post" className="sr-only">
          Escrever no Feed
        </label>
        <textarea
          id="novo-post"
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            setError(null);
          }}
          maxLength={FEED_LIMITS.postMax}
          rows={body ? 3 : 1}
          placeholder="Escrever um comentário"
          aria-describedby="novo-post-dica"
          aria-invalid={error ? true : undefined}
          className="block w-full resize-none rounded-[1.375rem] border border-fg-muted/40 bg-transparent px-5 py-2.5 text-[0.9375rem] placeholder:text-fg-muted focus:border-secondary-500"
        />

        {item ? (
          <div className="mt-3 flex items-center gap-3 rounded-card bg-surface p-3">
            <CoverImage src={item.imageUrl} alt="" category={item.category} className="size-12 shrink-0 rounded-md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-body3 font-extrabold text-primary-200 uppercase">{item.name}</p>
              <p className="truncate text-label2 text-fg-muted">
                {item.kind === "almanac" ? item.weekLabel : `${CATEGORY_LABEL[item.category]} · ${item.weekLabel}`}
              </p>
            </div>
            <button type="button" aria-label="Tirar o anexo" onClick={() => setItem(null)} className="rounded-full p-2 text-fg-muted hover:text-fg">
              <X aria-hidden size={16} />
            </button>
          </div>
        ) : null}
        {spotify !== null ? (
          <div className="mt-3 flex items-start gap-2">
            <TextField
              label="Link do Spotify"
              hideLabel
              placeholder="https://open.spotify.com/track/…"
              value={spotify}
              onChange={(e) => {
                setSpotify(e.target.value);
                setError(null);
              }}
              inputMode="url"
              autoCapitalize="none"
              spellCheck={false}
              className="min-w-0 flex-1"
            />
            <button type="button" aria-label="Tirar o link" onClick={() => setSpotify(null)} className="mt-3 rounded-full p-2 text-fg-muted hover:text-fg">
              <X aria-hidden size={16} />
            </button>
          </div>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="ghost" icon={<Disc3 size={16} />} disabled={Boolean(item) || spotify !== null} onClick={() => setPicking(true)}>
              Item do chart
            </Button>
            {/* Anexo do Almanaque fora por enquanto ([pensar depois], 02/12/2026); posts antigos com ele continuam aparecendo. */}
            <Button type="button" size="sm" variant="ghost" icon={<Link2 size={16} />} disabled={Boolean(item) || spotify !== null} onClick={() => setSpotify("")}>
              Link do Spotify
            </Button>
          </div>
          <div className="flex items-center gap-3">
            {/* Só avisa ao chegar no limite (pedido em 03/12/2026). */}
            {body.length >= FEED_LIMITS.postMax ? (
              <span role="status" className="text-xs text-warning-500">
                Limite de {FEED_LIMITS.postMax} caracteres
              </span>
            ) : null}
            <Button type="submit" size="sm" loading={busy}>
              Publicar
            </Button>
          </div>
        </div>
        <p id="novo-post-dica" className="mt-2 text-label2 text-fg-muted">
          {POST_HINT}
        </p>
        {error ? (
          <p role="alert" className="mt-2 text-label2 text-error-200">
            {error}
          </p>
        ) : null}
      </div>
      <AlmanacPicker
        open={pickingAlmanac}
        group={group}
        onClose={() => setPickingAlmanac(false)}
        onPick={(p) => {
          setItem(p);
          setPickingAlmanac(false);
        }}
      />
      <ItemPicker
        open={picking}
        group={group}
        onClose={() => setPicking(false)}
        onPick={(p) => {
          setItem(p);
          setPicking(false);
        }}
      />
    </form>
  );
}

/** Escolher um item de uma semana do chart: semana, categoria e o item. */
function ItemPicker({ open, group, onClose, onPick }: { open: boolean; group: Group; onClose: () => void; onPick: (p: Picked) => void }) {
  const weeks = groupWeeks(group);
  const [weekId, setWeekId] = useState<string | null>(null);
  const [category, setCategory] = useState<Category>("artist");
  const shownWeek = weekId ?? weeks[weeks.length - 1]?.id ?? null;
  const result = open && shownWeek ? readGroupWeek(group, shownWeek, category) : null;

  return (
    <Modal open={open} onClose={onClose} title="Anexar um item do chart">
      {weeks.length === 0 ? (
        <p className="text-body3 text-fg-muted">O grupo ainda não tem nenhuma semana fechada.</p>
      ) : (
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-label1">
            Semana
            <select
              value={shownWeek ?? ""}
              onChange={(e) => setWeekId(e.target.value)}
              className="h-12 rounded-xl border border-field-border bg-field px-4 text-body3 text-fg focus:border-secondary-500"
            >
              {weeks
                .map((w, i) => ({ w, i }))
                .reverse()
                .map(({ w, i }) => (
                  <option key={w.id} value={w.id}>
                    Semana #{i + 1} · {formatWeekRange(w.start, w.end)}
                  </option>
                ))}
            </select>
          </label>
          <SegmentedControl label="Categoria" size="sm" options={CATEGORY_OPTIONS} value={category} onChange={setCategory} />
          {result?.status === "ok" ? (
            <ul className="flex max-h-80 flex-col overflow-y-auto">
              {result.view.rows.map((row) => (
                <li key={row.item.id}>
                  <button
                    type="button"
                    onClick={() =>
                      onPick({
                        kind: "item",
                        weekId: result.view.week.id,
                        weekLabel: `Semana #${result.view.weekIndex + 1}`,
                        category,
                        itemId: row.item.id,
                        name: row.item.name,
                        artistName: row.item.artistName,
                        imageUrl: row.item.imageUrl,
                      })
                    }
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-white/5"
                  >
                    <span className="w-8 shrink-0 text-body3 font-extrabold">#{row.entry.position}</span>
                    <CoverImage src={row.item.imageUrl} alt="" category={category} className="size-10 shrink-0 rounded" />
                    <span className="min-w-0">
                      <span className="block truncate text-label1 font-bold">{row.item.name}</span>
                      {row.item.artistName ? <span className="block truncate text-xs text-fg-muted">{row.item.artistName}</span> : null}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-body3 text-fg-muted">O chart desta semana ainda não está disponível.</p>
          )}
        </div>
      )}
    </Modal>
  );
}

/** Escolher um item do Almanaque: o recorde, a categoria e o item (os 20 primeiros do ranking). */
function AlmanacPicker({ open, group, onClose, onPick }: { open: boolean; group: Group; onClose: () => void; onPick: (p: Picked) => void }) {
  const [recordId, setRecordId] = useState<AlmanacRecordId>(ALMANAC_RECORDS[0].id);
  const [category, setCategory] = useState<Category>("artist");
  const record = ALMANAC_RECORDS.find((r) => r.id === recordId) ?? ALMANAC_RECORDS[0];
  const cat: Category = record.allCategories ? "artist" : category;
  const result = open ? readAlmanac(groupAlmanacSource(group), record.id, cat) : null;

  return (
    <Modal open={open} onClose={onClose} title="Anexar um item do Almanaque">
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-label1">
          Recorde
          <select
            value={recordId}
            onChange={(e) => setRecordId(e.target.value as AlmanacRecordId)}
            className="h-12 rounded-xl border border-field-border bg-field px-4 text-body3 text-fg focus:border-secondary-500"
          >
            {ALMANAC_RECORDS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
        </label>
        {record.allCategories ? null : <SegmentedControl label="Categoria" size="sm" options={CATEGORY_OPTIONS} value={category} onChange={setCategory} />}
        {result?.status === "ok" && result.rows.length > 0 ? (
          <ul className="flex max-h-80 flex-col overflow-y-auto">
            {result.rows.slice(0, 20).map((row) => (
              <li key={row.item.id}>
                <button
                  type="button"
                  onClick={() =>
                    onPick({
                      kind: "almanac",
                      record: record.id,
                      weekLabel: `${record.title} · #${row.rank} · ${row.value} ${record.valueLabel.toLowerCase()}`,
                      category: cat,
                      itemId: row.item.id,
                      name: row.item.name,
                      artistName: row.item.artistName,
                      imageUrl: row.item.imageUrl,
                    })
                  }
                  className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-white/5"
                >
                  <span className="w-8 shrink-0 text-body3 font-extrabold">#{row.rank}</span>
                  <CoverImage src={row.item.imageUrl} alt="" category={cat} className="size-10 shrink-0 rounded" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-label1 font-bold">{row.item.name}</span>
                    {row.item.artistName ? <span className="block truncate text-xs text-fg-muted">{row.item.artistName}</span> : null}
                  </span>
                  <span className="shrink-0 font-mono text-label2 text-move-new">
                    {row.value} <span className="text-fg-muted">{record.valueLabel.toLowerCase()}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-body3 text-fg-muted">{result?.status === "no-history" ? "O grupo ainda não tem nenhuma semana fechada." : "Ninguém tem este recorde ainda."}</p>
        )}
      </div>
    </Modal>
  );
}
