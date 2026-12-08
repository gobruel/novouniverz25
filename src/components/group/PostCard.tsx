"use client";

import Link from "next/link";
import { ALMANAC_RECORDS, groupAlmanacSource, readAlmanac } from "@/data/almanac";
import { useState, type FormEvent } from "react";
import { BookOpen, ChevronRight, MoreHorizontal } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import { ConfirmDialog } from "@/components/ui/Modal";
import { MovementBadge } from "@/components/ui/MovementBadge";
import { Popover } from "@/components/ui/Popover";
import { SpotifyIcon } from "@/components/ui/SpotifyIcon";
import { ReportDialog } from "@/components/profile/PersonMenu";
import { CATEGORY_LABEL } from "@/data/categories";
import { ATTACHMENT_STATS, FEED_ERROR_TEXT, SPOTIFY_KIND_LABEL } from "@/data/feed-texts";
import { attachedItemView, type FeedAttachment, type FeedPost } from "@/data/feed";
import { FEED_LIMITS } from "@/domain/constants";
import { canDelete, canEdit, parseSpotifyUrl, validateText } from "@/domain/feed-rules";
import { timeAgo } from "@/domain/notification-rules";
import type { Group } from "@/domain/types";
import { weekFromFriday } from "@/domain/week-calendar";
import { formatNumber, formatWeekRange } from "@/lib/format";
import { feedService } from "@/services/feed";
import { CATEGORY_PARAM } from "./group-url";
import { MentionText } from "./MentionText";
import { ReactionBar } from "./ReactionBar";

/**
 * Post do Feed (grupo - feed.jpeg, em escala menor: no produto, o tamanho do
 * Figma ficou grande demais para uma lista): avatar ao lado, nome, @ e hora
 * numa linha, texto, anexo e reações alinhados ao nome. Sem respostas.
 */
export function PostCard({ post, group, viewerId, viewerIsAdmin, now }: { post: FeedPost; group: Group; viewerId: string; viewerIsAdmin: boolean; now: Date | null }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(post.body);
  const [menu, setMenu] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const a = post.author;
  const name = a.removed ? "Usuário removido" : a.displayName;
  const mine = canEdit(viewerId, a.id);
  const deletable = canDelete(viewerId, a.id, viewerIsAdmin);

  async function save(e: FormEvent) {
    e.preventDefault();
    const invalid = validateText(draft, FEED_LIMITS.postMax);
    if (invalid) return setError(FEED_ERROR_TEXT[invalid]);
    setBusy(true);
    const r = await feedService.editPost(group.id, post.id, draft);
    setBusy(false);
    if (r.ok) {
      setEditing(false);
      setError(null);
    } else setError(FEED_ERROR_TEXT[r.error]);
  }

  async function remove() {
    setBusy(true);
    const r = await feedService.deletePost(group.id, post.id);
    setBusy(false);
    setConfirmDelete(false);
    if (!r.ok) setError(FEED_ERROR_TEXT[r.error]);
  }

  return (
    <article aria-labelledby={`post-${post.id}`} className="flex gap-3 sm:gap-4">
      <Avatar person={a} size="md" />
      <div className="min-w-0 flex-1">
        <header className="flex items-start gap-2">
          <p className="min-w-0 flex-1 leading-tight">
            <span id={`post-${post.id}`} className="text-label1 font-extrabold">
              {a.handle && !a.removed ? (
                <Link href={`/perfil/${encodeURIComponent(a.handle)}`} className="hover:text-secondary-500">
                  {name}
                </Link>
              ) : (
                name
              )}
            </span>{" "}
            <span className="text-label2 text-fg-muted">
              {a.handle && !a.removed ? `@${a.handle} · ` : ""}
              {now ? timeAgo(post.createdAt, now) : ""}
              {post.editedAt ? " · editado" : ""}
            </span>
          </p>
          {mine || deletable || !a.removed ? (
            <Popover
              open={menu}
              onOpenChange={setMenu}
              label="Opções do post"
              width="w-44"
              className="p-2!"
              trigger={(props) => (
                <button type="button" {...props} aria-label="Opções do post" className="-mt-1 rounded-full p-1.5 text-fg-muted hover:bg-white/5 hover:text-fg">
                  <MoreHorizontal aria-hidden size={18} />
                </button>
              )}
            >
              <div className="flex flex-col text-left text-body3">
                {mine ? (
                  <MenuButton
                    onClick={() => {
                      setMenu(false);
                      setDraft(post.body);
                      setEditing(true);
                    }}
                  >
                    Editar
                  </MenuButton>
                ) : null}
                {deletable ? (
                  <MenuButton
                    onClick={() => {
                      setMenu(false);
                      setConfirmDelete(true);
                    }}
                  >
                    Apagar
                  </MenuButton>
                ) : null}
                {!mine && !a.removed ? (
                  <MenuButton
                    onClick={() => {
                      setMenu(false);
                      setReporting(true);
                    }}
                  >
                    Denunciar
                  </MenuButton>
                ) : null}
              </div>
            </Popover>
          ) : null}
        </header>

        {editing ? (
          <form onSubmit={save} noValidate className="mt-2 flex flex-col gap-2">
            <label htmlFor={`editar-post-${post.id}`} className="sr-only">
              Editar post
            </label>
            <textarea
              id={`editar-post-${post.id}`}
              value={draft}
              maxLength={FEED_LIMITS.postMax}
              onChange={(e) => setDraft(e.target.value)}
              rows={3}
              className="rounded-2xl border border-fg-muted/40 bg-transparent px-4 py-3 text-body3 focus:border-secondary-500"
            />
            <div className="flex gap-2">
              <Button size="sm" type="submit" loading={busy}>
                Salvar
              </Button>
              <Button size="sm" variant="ghost" type="button" onClick={() => setEditing(false)}>
                Cancelar
              </Button>
            </div>
          </form>
        ) : (
          <p className="mt-1 text-[0.9375rem] leading-relaxed whitespace-pre-line break-words text-fg/95">
            <MentionText body={post.body} />
          </p>
        )}

        {post.attachment ? (
          <div className="mt-3">
            <Attachment attachment={post.attachment} group={group} />
          </div>
        ) : null}
        <div className="mt-3">
          <ReactionBar reactions={post.reactions} label={`do post de ${name}`} onToggle={(emoji) => void feedService.reactPost(group.id, post.id, emoji)} />
        </div>
        {error ? (
          <p role="alert" className="mt-2 text-label2 text-error-200">
            {error}
          </p>
        ) : null}
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Apagar este post?"
        description="Não dá para desfazer."
        confirmLabel="Apagar"
        cancelLabel="Cancelar"
        loading={busy}
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
      <ReportDialog
        open={reporting}
        title="Denunciar post"
        sentText={`Denúncia enviada. Obrigado por avisar; ${name} não fica sabendo quem denunciou.`}
        send={(reason, details) => feedService.report("post", post.id, reason, details)}
        onClose={() => setReporting(false)}
      />
    </article>
  );
}

function MenuButton({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button type="button" onClick={onClick} className="rounded-lg px-3 py-2 text-left hover:bg-white/5">
      {children}
    </button>
  );
}

const CARD = "flex max-w-xl items-center gap-3 rounded-card bg-surface p-3 transition-colors hover:bg-white/[0.06] sm:gap-4 sm:pr-4";

/** Anexo: card do item na semana (posição, movimento e números) ou link do Spotify com o ícone. */
function Attachment({ attachment, group }: { attachment: FeedAttachment; group: Group }) {
  if (attachment.kind === "almanac") return <AlmanacAttachment attachment={attachment} group={group} />;
  if (attachment.kind === "spotify") {
    const kind = parseSpotifyUrl(attachment.url)?.kind;
    return (
      <a href={attachment.url} target="_blank" rel="noopener noreferrer" aria-label={`${attachment.title ?? "Link"} no Spotify`} className={CARD}>
        {attachment.imageUrl ? (
          <CoverImage src={attachment.imageUrl} alt="" category="album" className="size-14 shrink-0 rounded-md" />
        ) : (
          <span aria-hidden className="size-14 shrink-0 rounded-md bg-black/30" />
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-label1 font-extrabold text-primary-200 uppercase">{attachment.title ?? "Spotify"}</span>
          {attachment.artist ? <span className="block truncate text-label2 text-fg/85">{attachment.artist}</span> : null}
          {kind ? <span className="mt-1 inline-block rounded-full bg-white/10 px-2 py-0.5 text-xs font-bold">{SPOTIFY_KIND_LABEL[kind]}</span> : null}
        </span>
        <SpotifyIcon className="size-7 shrink-0 text-[#1ed760]" />
      </a>
    );
  }

  const { weekNumber, entry } = attachedItemView(group, attachment);
  const week = weekFromFriday(attachment.week);
  const href = `/grupo/${group.slug}?semana=${week.id}${attachment.category !== "artist" ? `&categoria=${CATEGORY_PARAM[attachment.category]}` : ""}&item=${encodeURIComponent(attachment.item.id)}`;
  const stats = entry
    ? ATTACHMENT_STATS.map((s) => ({ label: s.label, value: s.key === "peak" ? `#${entry.peak}` : formatNumber(entry[s.key]) }))
    : [];

  return (
    <Link href={href} className={`${CARD} flex-col !items-stretch`} aria-label={`${attachment.item.name}${entry ? `, #${entry.position}` : ""} na semana ${weekNumber ?? ""}. Ver no chart.`}>
      {/* Topo: semana no estilo do chart, datas embaixo; categoria no canto oposto. */}
      <span className="flex items-start justify-between gap-3">
        <span>
          <span className="block text-body3 leading-none font-extrabold italic">
            Semana <span className="text-primary-300">#{weekNumber ?? "–"}</span>
          </span>
          <span className="mt-1 block font-mono text-xs text-fg-muted">{formatWeekRange(week.start, week.end)}</span>
        </span>
        <span className="rounded-full border border-white/20 px-2.5 py-0.5 text-xs font-bold tracking-wide uppercase">{CATEGORY_LABEL[attachment.category]}</span>
      </span>
      <span className="flex items-center gap-3 sm:gap-4">
        {entry ? (
          <span className="flex w-10 shrink-0 flex-col items-center gap-1.5">
            <span className="text-h4 leading-none">{entry.position}</span>
            <MovementBadge movement={entry.movement} delta={entry.delta} />
          </span>
        ) : null}
        <CoverImage src={attachment.item.imageUrl} alt="" category={attachment.category} className="size-14 shrink-0 rounded-md" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-label1 font-extrabold text-primary-200 uppercase">{attachment.item.name}</span>
          {attachment.item.artistName ? <span className="block truncate text-label2 text-fg/85">{attachment.item.artistName}</span> : null}
          {entry ? <span className="block font-mono text-xs text-fg-muted sm:hidden">{formatNumber(entry.plays)} plays</span> : null}
        </span>
        {stats.length > 0 ? (
          <span className="hidden shrink-0 gap-4 sm:flex">
            {stats.map((s) => (
              <span key={s.label} className="flex flex-col items-center">
                <span className="font-mono text-body3 font-bold tabular-nums">{s.value}</span>
                <span className="text-xs font-bold tracking-wide text-fg-muted uppercase">{s.label}</span>
              </span>
            ))}
          </span>
        ) : null}
      </span>
    </Link>
  );
}

/** Anexo do Almanaque: o recorde, a posição no ranking e o número de agora (recalculado). */
function AlmanacAttachment({ attachment, group }: { attachment: Extract<FeedAttachment, { kind: "almanac" }>; group: Group }) {
  const record = ALMANAC_RECORDS.find((r) => r.id === attachment.record);
  const result = readAlmanac(groupAlmanacSource(group), attachment.record, attachment.category);
  const row = result.status === "ok" ? result.rows.find((r) => r.item.id === attachment.item.id) : undefined;
  const title = record?.title ?? "Almanaque";
  const meta = [title, record?.allCategories ? null : CATEGORY_LABEL[attachment.category]].filter(Boolean).join(" · ");
  return (
    <Link href={`/grupo/${group.slug}?aba=almanaque`} className={CARD} aria-label={`${attachment.item.name}: ${meta}${row ? `, #${row.rank} com ${row.value}` : ""}. Ver no Almanaque.`}>
      {row ? <span className="w-10 shrink-0 text-center text-h4 leading-none">#{row.rank}</span> : null}
      <CoverImage src={attachment.item.imageUrl} alt="" category={attachment.category} className="size-14 shrink-0 rounded-md" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-label1 font-extrabold text-primary-200 uppercase">{attachment.item.name}</span>
        {attachment.item.artistName ? <span className="block truncate text-label2 text-fg/85">{attachment.item.artistName}</span> : null}
        <span className="mt-0.5 flex items-center gap-1.5 font-mono text-xs text-fg-muted">
          <BookOpen aria-hidden size={12} /> {meta}
        </span>
      </span>
      {row && record ? (
        <span className="flex shrink-0 flex-col items-center">
          <span className="font-mono text-body3 font-bold text-move-new tabular-nums">{formatNumber(row.value)}</span>
          <span className="text-xs font-bold tracking-wide text-fg-muted uppercase">{record.valueLabel}</span>
        </span>
      ) : null}
      <ChevronRight aria-hidden size={18} className="shrink-0 text-fg-muted" />
    </Link>
  );
}
