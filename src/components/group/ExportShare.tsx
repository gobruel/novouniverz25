"use client";

import { useState } from "react";
import { Check, ImageIcon, Link2, ListMusic } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ImageExporter } from "@/components/share/ImageExporter";
import { CATEGORIES, getLatestGroupSummary } from "@/data/group-summary";
import { listActiveMembers } from "@/data/repository";
import type { Category, Group, MusicItem, User } from "@/domain/types";
import { profileSummary } from "@/data/personal-chart";
import { getGroupWeekChart, getItem, getUserWeeklyRanking } from "@/data/repository";
import type { ShareImageData, ShareRow } from "@/domain/share-image";
import { formatWeekRange } from "@/lib/format";
import { PLAYLIST_SITE } from "@/data/playlist";
import { brDay, periodTitle, readSpecialChart } from "@/data/special-charts";
import type { SpecialPeriod } from "@/domain/special-charts";

/*
 * Exportar e compartilhar: "Copiar link", a imagem (6 modelos, 02/12/2026) e "Criar playlist"
 * (08/12/2026: copia a lista de músicas e abre o Tune My Music; a API do Spotify só aceita 5 pessoas).
 */

/**
 * O que a janela mostra: o mesmo para o grupo e para o chart pessoal.
 * `link` é o endereço copiado em "Copiar link"; `people` aparece com "Fotos".
 */
export interface SharePreview {
  title: string;
  weekNumber: number;
  week: { start: string; end: string };
  top: Record<Category, { item: MusicItem; plays: number } | null>;
  totalPlays: number | null;
  people: User[];
  link: string;
  /** Chart especial: nome ("Novembro 2026") e período; sem isto, é a semana. */
  special?: { name: string; range: string };
  /** Dados da imagem de exportar (top 10 de cada categoria). */
  image: ShareImageData;
  /** Músicas do chart, em ordem, como "Artista - Música" (Criar playlist). */
  playlist: string[];
}

const TOP = 10;
const playlistLine = (item: MusicItem) => (item.artistName ? `${item.artistName} - ${item.name}` : item.name);
const playlistOf = (itemIds: string[]) => itemIds.flatMap((id) => {
  const item = getItem(id);
  return item ? [playlistLine(item)] : [];
});
const rowOf = (item: MusicItem, plays: number, extra: Partial<ShareRow> = {}): ShareRow => ({
  name: item.name,
  artist: item.artistName,
  imageUrl: item.imageUrl ?? null,
  plays,
  ...extra,
});

/** Prévia do chart especial do grupo: o #1 de cada categoria no período. */
export function specialSharePreview(group: Group, period: SpecialPeriod): SharePreview | null {
  const results = CATEGORIES.map((c) => [c, readSpecialChart(group, period, c)] as const);
  const artist = results[0][1];
  if (artist.status !== "ok") return null;
  const top = {} as SharePreview["top"];
  for (const [c, res] of results) {
    const first = res.status === "ok" ? res.rows[0] : undefined;
    top[c] = first ? { item: first.item, plays: first.entry.plays } : null;
  }
  const { title, highlight } = periodTitle(period);
  const rows = {} as ShareImageData["rows"];
  for (const [c, res] of results) rows[c] = res.status === "ok" ? res.rows.slice(0, TOP).map((r) => rowOf(r.item, r.entry.plays, { weeksOnChart: r.entry.weeksOnChart })) : [];
  const members = listActiveMembers(group);
  const lastWeek = artist.weekIds.at(-1) ?? "";
  return {
    title: group.name,
    weekNumber: 0,
    week: { start: lastWeek, end: lastWeek },
    top,
    totalPlays: artist.rows.reduce((sum, row) => sum + row.entry.plays, 0),
    people: members,
    link: `/grupo/${group.slug}?especial=${period.id}`,
    playlist: (() => {
      const tracks = results.find(([c]) => c === "track")?.[1];
      return tracks?.status === "ok" ? tracks.rows.map((r) => playlistLine(r.item)) : [];
    })(),
    special: { name: `${title} ${highlight}`, range: `${brDay(period.from)} – ${brDay(period.to)}` },
    image: {
      kind: "group",
      title: group.name,
      heading: `${title} ${highlight}`,
      range: `${brDay(period.from)} – ${brDay(period.to)}`,
      totalPlays: artist.rows.reduce((sum, row) => sum + row.entry.plays, 0),
      memberCount: members.length,
      rows,
    },
  };
}

/** Prévia do grupo: a última semana fechada. */
export function groupSharePreview(group: Group): SharePreview | null {
  const s = getLatestGroupSummary(group);
  if (!s) return null;
  const top = {} as SharePreview["top"];
  for (const c of CATEGORIES) top[c] = s.top[c] ? { item: s.top[c]!.item, plays: s.top[c]!.entry.plays } : null;
  const rows = {} as ShareImageData["rows"];
  for (const c of CATEGORIES) {
    rows[c] = (getGroupWeekChart(group.id, s.week.id, c)?.entries ?? []).slice(0, TOP).flatMap((e) => {
      const item = getItem(e.itemId);
      return item ? [rowOf(item, e.plays, { movement: e.movement, delta: e.delta, weeksOnChart: e.weeksOnChart })] : [];
    });
  }
  const members = listActiveMembers(group);
  return {
    title: group.name,
    weekNumber: s.weekNumber,
    week: s.week,
    top,
    totalPlays: s.totalPlays,
    people: members,
    link: `/grupo/${group.slug}?semana=${s.weekNumber}`,
    playlist: playlistOf((getGroupWeekChart(group.id, s.week.id, "track")?.entries ?? []).slice(0, group.chartSize).map((e) => e.itemId)),
    image: {
      kind: "group",
      title: group.name,
      handle: group.slug,
      heading: `Semana #${s.weekNumber}`,
      range: formatWeekRange(s.week.start, s.week.end).replaceAll(" de ", " "),
      totalPlays: s.totalPlays,
      memberCount: members.length,
      rows,
    },
  };
}

/** Prévia do chart pessoal: a última semana com dados. */
export function personalSharePreview(user: User): SharePreview | null {
  const s = profileSummary(user);
  if (!s.week) return null;
  const week = s.week;
  const top = {} as SharePreview["top"];
  const rows = {} as ShareImageData["rows"];
  for (const c of CATEGORIES) {
    rows[c] = (getUserWeeklyRanking(user.id, week.id, c)?.entries ?? [])
      .slice()
      .sort((a, b) => a.position - b.position)
      .slice(0, TOP)
      .flatMap((e) => {
        const item = getItem(e.itemId);
        return item ? [rowOf(item, e.plays)] : [];
      });
    const first = getUserWeeklyRanking(user.id, week.id, c)?.entries.find((e) => e.position === 1);
    const item = first ? getItem(first.itemId) : undefined;
    top[c] = first && item ? { item, plays: first.plays } : null;
  }
  return {
    title: user.displayName,
    weekNumber: s.weekIndex + 1,
    week,
    top,
    totalPlays: s.weekPlays,
    people: [user],
    link: `/perfil/${user.handle}`,
    playlist: playlistOf(
      (getUserWeeklyRanking(user.id, week.id, "track")?.entries ?? [])
        .slice()
        .sort((a, b) => a.position - b.position)
        .map((e) => e.itemId),
    ),
    image: {
      kind: "personal",
      title: user.displayName,
      handle: user.handle,
      avatarUrl: user.avatarUrl ?? null,
      heading: `Semana #${s.weekIndex + 1}`,
      range: formatWeekRange(week.start, week.end).replaceAll(" de ", " "),
      totalPlays: s.weekPlays,
      rows,
    },
  };
}


/** Card da coluna do grupo (grupo.jpeg › Exportar e Compartilhar), com o fundo roxo. */
export function ExportShareCard({ group, preview }: { group: Group; preview?: SharePreview | null }) {
  return <ExportShareBox preview={preview === undefined ? groupSharePreview(group) : preview} />;
}

/** Copia o link do chart e avisa por um tempo. */
function useCopyLink(preview: SharePreview | null) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    if (!preview) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${preview.link}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }
  return { copied, copy };
}

function copyLabel(preview: SharePreview, copied: boolean) {
  if (copied) return "Link copiado";
  return preview.special ? "Copiar link do especial" : "Copiar link";
}

/**
 * O card roxo; serve ao grupo e ao perfil: Copiar link, Exportar imagem e Criar playlist.
 */
export function ExportShareBox({ preview }: { preview: SharePreview | null }) {
  const { copied, copy } = useCopyLink(preview);
  const [imageOpen, setImageOpen] = useState(false);
  return (
    <section aria-labelledby="exportar-titulo" className="rounded-card bg-surface p-5 text-center">
      <h3 id="exportar-titulo" className="text-body3 font-bold">
        Exportar e Compartilhar
      </h3>
      <p className="mt-0.5 text-xs text-fg/90">Deixe o mundo conhecer o seu chart!</p>
      {preview ? (
        <Button size="sm" className="mt-4 w-full" icon={copied ? <Check aria-hidden size={16} /> : <Link2 aria-hidden size={16} />} onClick={copy}>
          {copyLabel(preview, copied)}
        </Button>
      ) : (
        <p className="mt-4 text-label2 text-fg-muted">Ainda não há semana fechada para compartilhar.</p>
      )}
      {preview ? (
        <Button size="sm" variant="ghost" className="mt-2 w-full" icon={<ImageIcon aria-hidden size={16} />} onClick={() => setImageOpen(true)}>
          Exportar imagem
        </Button>
      ) : null}
      {preview && preview.playlist.length > 0 ? <PlaylistButton lines={preview.playlist} /> : null}
      <ShareImageDialog preview={preview} open={imageOpen} onClose={() => setImageOpen(false)} />
      <span aria-live="polite" className="sr-only">
        {copied ? "Link copiado" : ""}
      </span>
    </section>
  );
}

/** Janela "Compartilhar" do chart: o link e a imagem. */
export function ShareImageDialog({ preview, open, onClose }: { preview: SharePreview | null; open: boolean; onClose: () => void }) {
  const { copied, copy } = useCopyLink(preview);
  // Título curto (cabia em duas linhas); a semana ou o especial vai no texto.
  const what = preview ? (preview.special ? preview.special.name : `a semana #${preview.weekNumber}`) : null;
  return (
    <Modal open={open} onClose={onClose} title="Compartilhar" className="max-w-4xl!">
      {!preview ? (
        <p className="text-body3 text-fg-muted">Ainda não há nenhuma semana fechada para compartilhar.</p>
      ) : (
        <div className="flex flex-col gap-3 text-left">
          <div className="flex flex-col gap-3 rounded-lg border border-white/10 p-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-body3 text-fg/90">Copie o link de {what} ou exporte uma imagem.</p>
            <Button size="sm" className="shrink-0" icon={copied ? <Check aria-hidden size={16} /> : <Link2 aria-hidden size={16} />} onClick={copy}>
              {copyLabel(preview, copied)}
            </Button>
          </div>
          {open ? <ImageExporter data={preview.image} /> : null}
          <span aria-live="polite" className="sr-only">
            {copied ? "Link copiado" : ""}
          </span>
        </div>
      )}
    </Modal>
  );
}

/**
 * Criar playlist (decidido em 08/12/2026): copia as músicas, uma por linha ("Artista - Música"),
 * e abre o Tune My Music, onde a pessoa cola o texto e escolhe o serviço (Spotify, Deezer, Apple Music…).
 */
function PlaylistButton({ lines }: { lines: string[] }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  async function create() {
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setState("copied");
    } catch {
      setState("failed");
    }
    window.open(PLAYLIST_SITE.url, "_blank", "noopener,noreferrer");
  }
  return (
    <>
      <Button size="sm" variant="ghost" className="mt-2 w-full" icon={<ListMusic aria-hidden size={16} />} onClick={create}>
        Criar playlist
      </Button>
      <p aria-live="polite" className="mt-2 text-xs text-fg-muted">
        {state === "copied"
          ? `${lines.length} músicas copiadas. ${PLAYLIST_SITE.howTo}`
          : state === "failed"
            ? "Não deu para copiar a lista. Tente de novo."
            : `Abre o ${PLAYLIST_SITE.name} com as músicas do chart.`}
      </p>
    </>
  );
}
