"use client";

import { useState } from "react";
import { Check, ImageIcon, Link2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SpotifyIcon } from "@/components/ui/SpotifyIcon";
import { Modal } from "@/components/ui/Modal";
import { ImageExporter } from "@/components/share/ImageExporter";
import { CATEGORIES, getLatestGroupSummary } from "@/data/group-summary";
import { listActiveMembers } from "@/data/repository";
import type { Category, Group, MusicItem, User } from "@/domain/types";
import { profileSummary } from "@/data/personal-chart";
import { getGroupWeekChart, getItem, getUserWeeklyRanking } from "@/data/repository";
import { hasShareRows, type ShareImageData, type ShareRow } from "@/domain/share-image";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatWeekRange } from "@/lib/format";
import { PLAYLIST_TEXT } from "@/data/playlist";
import { openPlaylist, type PlaylistPayload } from "@/services/playlist";
import { weekDate } from "@/data/feed";
import { getCurrentUserId } from "@/data/repository";
import { brDay, periodTitle, readSpecialChart } from "@/data/special-charts";
import type { SpecialPeriod } from "@/domain/special-charts";

/*
 * Exportar e compartilhar: "Copiar link", a imagem (6 modelos, 02/12/2026) e a playlist do grupo
 * no Spotify (08/12/2026: uma por grupo, criada pela conta do app, com a semana mais recente).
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
  /** Playlist do grupo no Spotify (só no chart semanal do grupo). `current`: é a semana mais recente. */
  playlist?: { payload: PlaylistPayload; current: boolean };
}

const TOP = 10;
const rowOf = (item: MusicItem, plays: number, extra: Partial<ShareRow> = {}): ShareRow => ({
  name: item.name,
  artist: item.artistName,
  imageUrl: item.imageUrl ?? null,
  plays,
  ...extra,
});

/** Bolinhas do topo da imagem (até 8). */
const peopleOf = (users: User[]) => users.slice(0, 8).map((u) => ({ name: u.displayName, avatarUrl: u.avatarUrl ?? null }));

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
  const trackChart = results.find(([c]) => c === "track")?.[1];
  const specialTracks = trackChart?.status === "ok" ? trackChart.rows.slice(0, group.chartSize).map((r) => r.item.id) : [];
  return {
    title: group.name,
    weekNumber: 0,
    week: { start: lastWeek, end: lastWeek },
    top,
    totalPlays: artist.rows.reduce((sum, row) => sum + row.entry.plays, 0),
    people: members,
    link: `/grupo/${group.slug}?especial=${period.id}`,
    special: { name: `${title} ${highlight}`, range: `${brDay(period.from)} – ${brDay(period.to)}` },
    // Especial: criada uma vez; o chart do período não muda.
    playlist: specialTracks.length
      ? {
          payload: { kind: "especial", groupId: group.id, periodId: period.id, name: `${title} ${highlight}`, range: `${brDay(period.from)} – ${brDay(period.to)}`, itemIds: specialTracks },
          current: true,
        }
      : undefined,
    image: {
      kind: "group",
      title: group.name,
      heading: `${title} ${highlight}`,
      range: `${brDay(period.from)} – ${brDay(period.to)}`,
      totalPlays: artist.rows.reduce((sum, row) => sum + row.entry.plays, 0),
      memberCount: members.length,
      people: peopleOf(members),
      rows,
    },
  };
}

/** Prévia do grupo: a semana aberta (weekId) ou, sem ela, a última semana fechada. */
export function groupSharePreview(group: Group, weekId?: string): SharePreview | null {
  const s = (weekId ? getLatestGroupSummary(group, weekId) : null) ?? getLatestGroupSummary(group);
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
  // A playlist do grupo é sempre a da semana mais recente, mesmo vendo uma semana antiga (10/12/2026).
  const latest = getLatestGroupSummary(group) ?? s;
  const trackIds = (getGroupWeekChart(group.id, latest.week.id, "track")?.entries ?? []).slice(0, group.chartSize).map((e) => e.itemId);
  return {
    title: group.name,
    weekNumber: s.weekNumber,
    week: s.week,
    top,
    totalPlays: s.totalPlays,
    people: members,
    link: `/grupo/${group.slug}?semana=${s.weekNumber}`,
    playlist: trackIds.length
      ? { payload: { kind: "grupo", groupId: group.id, weekId: weekDate(latest.week.id), itemIds: trackIds }, current: latest.week.id === s.week.id }
      : undefined,
    image: {
      kind: "group",
      title: group.name,
      handle: group.slug,
      heading: `Semana #${s.weekNumber}`,
      range: formatWeekRange(s.week.start, s.week.end).replaceAll(" de ", " "),
      totalPlays: s.totalPlays,
      memberCount: members.length,
      people: peopleOf(members),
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
  const personalTracks = (getUserWeeklyRanking(user.id, week.id, "track")?.entries ?? [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .slice(0, 25)
    .map((e) => e.itemId);
  return {
    title: user.displayName,
    weekNumber: s.weekIndex + 1,
    week,
    top,
    totalPlays: s.weekPlays,
    people: [user],
    link: `/perfil/${user.handle}`,
    // Perfil: só a própria pessoa vê o botão (a playlist é pública no Spotify).
    playlist:
      getCurrentUserId() === user.id && personalTracks.length
        ? { payload: { kind: "perfil", userId: user.id, weekId: weekDate(week.id), weekNumber: s.weekIndex + 1, itemIds: personalTracks }, current: true }
        : undefined,
    image: {
      kind: "personal",
      title: user.displayName,
      handle: user.handle,
      avatarUrl: user.avatarUrl ?? null,
      people: peopleOf([user]),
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
 * O card roxo; serve ao grupo, ao especial e ao perfil: playlist no Spotify e Exportar imagem.
 */
export function ExportShareBox({ preview }: { preview: SharePreview | null }) {
  const [imageOpen, setImageOpen] = useState(false);
  // 08/12/2026: a playlist no lugar do "Copiar link" (o link continua na janela de Exportar imagem).
  return (
    <section aria-labelledby="exportar-titulo" className="rounded-card bg-surface p-5 text-center">
      <h3 id="exportar-titulo" className="text-body3 font-bold">
        Exportar e Compartilhar
      </h3>
      <p className="mt-0.5 text-xs text-fg/90">Deixe o mundo conhecer o seu chart!</p>
      {!preview ? <p className="mt-4 text-label2 text-fg-muted">Ainda não há semana fechada para compartilhar.</p> : null}
      {preview?.playlist ? <PlaylistButton key={JSON.stringify(preview.playlist.payload).slice(0, 200)} {...preview.playlist} /> : null}
      {preview ? (
        <Button size="sm" variant="ghost" className="mt-2 w-full" icon={<ImageIcon aria-hidden size={16} />} onClick={() => setImageOpen(true)}>
          Exportar imagem
        </Button>
      ) : null}
      <ShareImageDialog preview={preview} open={imageOpen} onClose={() => setImageOpen(false)} />
    </section>
  );
}

/** Janela "Compartilhar" do chart: o link e a imagem. */
export function ShareImageDialog({ preview, open, onClose }: { preview: SharePreview | null; open: boolean; onClose: () => void }) {
  const { copied, copy } = useCopyLink(preview);
  // Título curto (cabia em duas linhas); a semana ou o especial vai no texto.
  // "da semana #5" / "de Retrospectiva 2026" (12/12/2026: antes saía "de a semana").
  const ofWhat = preview ? (preview.special ? `de ${preview.special.name}` : `da semana #${preview.weekNumber}`) : null;
  return (
    <Modal open={open} onClose={onClose} title="Compartilhar" className="max-w-4xl!">
      {!preview ? (
        <p className="text-body3 text-fg-muted">Ainda não há nenhuma semana fechada para compartilhar.</p>
      ) : (
        <div className="flex flex-col gap-3 text-left">
          <div className="flex flex-col gap-3 rounded-lg border border-white/10 p-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-body3 text-fg/90">Copie o link {ofWhat} ou exporte uma imagem.</p>
            <Button size="sm" className="shrink-0" icon={copied ? <Check aria-hidden size={16} /> : <Link2 aria-hidden size={16} />} onClick={copy}>
              {copyLabel(preview, copied)}
            </Button>
          </div>
          {/* 09/12/2026: a playlist também aqui, porque o card roxo só aparece a partir de 1024 px. */}
          {preview.playlist ? (
            <div className="rounded-lg border border-white/10 p-3 lg:hidden">
              <p className="mb-3 text-body3 text-fg/90">Monte uma playlist com as músicas {ofWhat}.</p>
              <PlaylistButton {...preview.playlist} className="w-full sm:w-auto" />
            </div>
          ) : null}
          {open && hasShareRows(preview.image) ? <ImageExporter data={preview.image} /> : null}
          {/* Semana sem dados: a imagem sairia sem músicas (achado de 09/12/2026). */}
          {open && !hasShareRows(preview.image) ? (
            <EmptyState icon={<ImageIcon aria-hidden size={28} />} title="Sem imagem para esta semana" description="Ninguém teve dados nesta semana. Escolha outra semana para exportar." />
          ) : null}
          <span aria-live="polite" className="sr-only">
            {copied ? "Link copiado" : ""}
          </span>
        </div>
      )}
    </Modal>
  );
}

/**
 * Playlist no Spotify (08/12/2026): grupo, perfil e especial. Renova se precisar e abre.
 * Em semana antiga (decidido em 10/12/2026): o botão continua ativo, mas diz que abre a
 * playlist da semana mais recente (a do grupo é sempre essa). A aba abre já no clique
 * (senão o navegador bloqueia) e recebe o link quando o servidor responde.
 */
function PlaylistButton({ payload, current, className = "mt-4 w-full" }: { payload: PlaylistPayload; current: boolean; className?: string }) {
  type State = { kind: "idle" | "loading" } | { kind: "done" | "error"; text: string; url?: string };
  const [state, setState] = useState<State>({ kind: "idle" });
  async function open() {
    if (state.kind === "loading") return;
    const tab = window.open("about:blank", "_blank");
    setState({ kind: "loading" });
    const res = await openPlaylist(payload);
    if (!res.ok) {
      tab?.close();
      setState({ kind: "error", text: PLAYLIST_TEXT.errors[res.error] ?? PLAYLIST_TEXT.errors.default });
      return;
    }
    const text = PLAYLIST_TEXT.found(res.foundCount, res.trackCount);
    if (tab && !tab.closed) {
      tab.opener = null;
      tab.location.href = res.url;
      setState({ kind: "done", text });
    } else {
      setState({ kind: "done", text: `${text} ${PLAYLIST_TEXT.popupBlocked}`, url: res.url });
    }
  }
  const message = state.kind === "done" || state.kind === "error" ? state.text : "";
  return (
    <>
      <Button
        size="sm"
        className={className}
        icon={state.kind === "done" ? <Check aria-hidden size={16} /> : <SpotifyIcon className="size-4" />}
        onClick={open}
        aria-disabled={state.kind === "loading" || undefined}
      >
        {state.kind === "loading" ? PLAYLIST_TEXT.loading : current ? PLAYLIST_TEXT.button : PLAYLIST_TEXT.buttonLatest}
      </Button>
      <p aria-live="polite" className="mt-2 text-xs text-fg-muted empty:hidden">
        {state.kind === "loading" ? "" : message}
      </p>
      {state.kind === "done" && state.url ? (
        <a href={state.url} target="_blank" rel="noopener noreferrer" className="mt-1 block break-all text-xs underline">
          {state.url}
        </a>
      ) : null}
    </>
  );
}
