"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { MoreHorizontal } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button, buttonClasses } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import { ConfirmDialog } from "@/components/ui/Modal";
import { Popover } from "@/components/ui/Popover";
import { ReportDialog } from "@/components/profile/PersonMenu";
import { FEED_ERROR_TEXT } from "@/data/feed-texts";
import type { FeedAttachment, FeedPost } from "@/data/feed";
import { FEED_LIMITS } from "@/domain/constants";
import { canDelete, canEdit, validateText } from "@/domain/feed-rules";
import { timeAgo } from "@/domain/notification-rules";
import type { Group } from "@/domain/types";
import { weekFromFriday } from "@/domain/week-calendar";
import { groupWeeks } from "@/data/group-chart";
import { formatWeekRange } from "@/lib/format";
import { feedService } from "@/services/feed";
import { CATEGORY_PARAM } from "./group-url";
import { MentionText } from "./MentionText";
import { ReactionBar } from "./ReactionBar";

/** Post do Feed (grupo - feed.jpeg): autor, texto, anexo e reações. Sem respostas. */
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
    <article aria-labelledby={`post-${post.id}`} className="flex flex-col gap-4">
      <header className="flex items-start gap-4">
        <Avatar person={a} size="lg" />
        <div className="min-w-0 flex-1">
          <h3 id={`post-${post.id}`} className="truncate text-h4">
            {a.handle && !a.removed ? (
              <Link href={`/perfil/${encodeURIComponent(a.handle)}`} className="hover:text-secondary-500">
                {name}
              </Link>
            ) : (
              name
            )}
          </h3>
          <p className="truncate text-body3 text-fg-muted">
            {a.handle && !a.removed ? `@${a.handle} · ` : ""}
            {now ? timeAgo(post.createdAt, now) : ""}
            {post.editedAt ? " · editado" : ""}
          </p>
        </div>
        {mine || deletable || !a.removed ? (
          <Popover
            open={menu}
            onOpenChange={setMenu}
            label="Opções do post"
            width="w-48"
            trigger={(props) => (
              <button type="button" {...props} aria-label="Opções do post" className="rounded-full p-2 text-fg-muted hover:bg-white/5 hover:text-fg">
                <MoreHorizontal aria-hidden size={18} />
              </button>
            )}
          >
            <div className="flex flex-col text-left text-body3">
              {mine ? (
                <MenuButton onClick={() => (setMenu(false), setEditing(true), setDraft(post.body))}>Editar</MenuButton>
              ) : null}
              {deletable ? <MenuButton onClick={() => (setMenu(false), setConfirmDelete(true))}>Apagar</MenuButton> : null}
              {!mine && !a.removed ? <MenuButton onClick={() => (setMenu(false), setReporting(true))}>Denunciar</MenuButton> : null}
            </div>
          </Popover>
        ) : null}
      </header>

      {editing ? (
        <form onSubmit={save} noValidate className="flex flex-col gap-2">
          <label htmlFor={`editar-post-${post.id}`} className="sr-only">
            Editar post
          </label>
          <textarea
            id={`editar-post-${post.id}`}
            value={draft}
            maxLength={FEED_LIMITS.postMax}
            onChange={(e) => setDraft(e.target.value)}
            rows={3}
            className="rounded-[1.25rem] border border-fg-muted/40 bg-transparent px-5 py-3 text-body3 focus:border-primary-500"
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
        <p className="text-body1 whitespace-pre-line break-words">
          <MentionText body={post.body} />
        </p>
      )}

      {post.attachment ? <Attachment attachment={post.attachment} group={group} /> : null}
      <ReactionBar reactions={post.reactions} label={`do post de ${name}`} onToggle={(emoji) => void feedService.reactPost(group.id, post.id, emoji)} />
      {error ? (
        <p role="alert" className="text-label2 text-error-200">
          {error}
        </p>
      ) : null}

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

/** Anexo: link do Spotify (com título e capa, se o oEmbed respondeu) ou card do item da semana. */
function Attachment({ attachment, group }: { attachment: FeedAttachment; group: Group }) {
  if (attachment.kind === "spotify") {
    return (
      <a
        href={attachment.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex max-w-xl items-center gap-4 rounded-card bg-surface px-5 py-4 hover:bg-white/5"
      >
        {attachment.imageUrl ? <CoverImage src={attachment.imageUrl} alt="" category="album" className="size-16 shrink-0 rounded" /> : null}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body1 font-extrabold text-primary-200 uppercase">{attachment.title ?? "Ouvir no Spotify"}</span>
          <span className="block text-label2 text-fg-muted">{attachment.title ? "Ouvir no Spotify" : "open.spotify.com"}</span>
        </span>
        <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#1ed760] text-lg font-black text-neutral-950">
          ♫
        </span>
      </a>
    );
  }
  const weeks = groupWeeks(group);
  const index = weeks.findIndex((w) => w.id === `w-${attachment.week}`);
  const week = weekFromFriday(attachment.week);
  const href = `/grupo/${group.slug}?semana=${week.id}${attachment.category !== "artist" ? `&categoria=${CATEGORY_PARAM[attachment.category]}` : ""}`;
  return (
    <div className="max-w-md rounded-card bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-h4">
          Semana <span className="text-primary-500">#{index >= 0 ? index + 1 : "–"}</span>
        </p>
        <Link href={href} className={buttonClasses("primary", "sm")}>
          Ver chart completo
        </Link>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <CoverImage src={attachment.item.imageUrl} alt="" category={attachment.category} className="size-20 shrink-0 rounded" />
        <div className="min-w-0">
          <p className="truncate text-body1 font-extrabold text-primary-200 uppercase">{attachment.item.name}</p>
          {attachment.item.artistName ? <p className="truncate text-body3 text-fg/90">{attachment.item.artistName}</p> : null}
        </div>
      </div>
      <p className="mt-4 font-mono text-label2 text-fg-muted">{formatWeekRange(week.start, week.end)}</p>
    </div>
  );
}
