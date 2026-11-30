"use client";

import { useState } from "react";
import { ListMusic, Share2 } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { AvatarStack } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import { Modal } from "@/components/ui/Modal";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Switch } from "@/components/ui/Switch";
import { TextField } from "@/components/ui/TextField";
import { CATEGORIES, getLatestGroupSummary } from "@/data/group-summary";
import { listActiveMembers } from "@/data/repository";
import type { Category, Group, MusicItem, User } from "@/domain/types";
import { profileSummary } from "@/data/personal-chart";
import { getItem, getUserWeeklyRanking } from "@/data/repository";
import { cn } from "@/lib/cn";
import { brDay, periodTitle, readSpecialChart } from "@/data/special-charts";
import type { SpecialPeriod } from "@/domain/special-charts";
import { formatNumber, formatWeekRange } from "@/lib/format";

/*
 * Exportar e compartilhar (teste do redesign, 29/11/2026). Só o visual por enquanto:
 * [DECIDIR] quais modelos e formatos entram, como a imagem é gerada e como a playlist
 * funciona de fato. O único botão que já funciona é "Copiar link da semana".
 */

const TOP_LABEL: Record<Category, string> = { artist: "Top 1 Artista", track: "Top 1 Música", album: "Top 1 Álbum" };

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
}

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
  const lastWeek = artist.weekIds.at(-1) ?? "";
  return {
    title: group.name,
    weekNumber: 0,
    week: { start: lastWeek, end: lastWeek },
    top,
    totalPlays: artist.rows.reduce((sum, row) => sum + row.entry.plays, 0),
    people: listActiveMembers(group),
    link: `/grupo/${group.slug}?especial=${period.id}`,
    special: { name: `${title} ${highlight}`, range: `${brDay(period.from)} – ${brDay(period.to)}` },
  };
}

/** Prévia do grupo: a última semana fechada. */
export function groupSharePreview(group: Group): SharePreview | null {
  const s = getLatestGroupSummary(group);
  if (!s) return null;
  const top = {} as SharePreview["top"];
  for (const c of CATEGORIES) top[c] = s.top[c] ? { item: s.top[c]!.item, plays: s.top[c]!.entry.plays } : null;
  return {
    title: group.name,
    weekNumber: s.weekNumber,
    week: s.week,
    top,
    totalPlays: s.totalPlays,
    people: listActiveMembers(group),
    link: `/grupo/${group.slug}?semana=${s.week.id}`,
  };
}

/** Prévia do chart pessoal: a última semana com dados. */
export function personalSharePreview(user: User): SharePreview | null {
  const s = profileSummary(user);
  if (!s.week) return null;
  const week = s.week;
  const top = {} as SharePreview["top"];
  for (const c of CATEGORIES) {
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
  };
}

/** Card da coluna do grupo (grupo.jpeg › Exportar e Compartilhar), com o fundo roxo. */
export function ExportShareCard({ group, preview }: { group: Group; preview?: SharePreview | null }) {
  return <ExportShareBox preview={preview === undefined ? groupSharePreview(group) : preview} />;
}

/** O card roxo com os dois botões; serve ao grupo e ao perfil. */
export function ExportShareBox({ preview }: { preview: SharePreview | null }) {
  const [open, setOpen] = useState<"image" | "playlist" | null>(null);
  return (
    <section aria-labelledby="exportar-titulo" className="rounded-card bg-surface p-5 text-center">
      <h3 id="exportar-titulo" className="text-body3 font-bold">
        Exportar e Compartilhar
      </h3>
      <p className="mt-0.5 text-xs text-fg/90">Deixe o mundo conhecer o seu chart!</p>
      <Button size="sm" className="mt-4 w-full" icon={<ListMusic aria-hidden size={16} />} onClick={() => setOpen("playlist")}>
        Transformar em playlist
      </Button>
      <Button size="sm" variant="ghost" className="mt-2 w-full" icon={<Share2 aria-hidden size={16} />} onClick={() => setOpen("image")}>
        Compartilhar em imagem
      </Button>
      <ShareImageDialog preview={preview} open={open === "image"} onClose={() => setOpen(null)} />
      <PlaylistDialog key={preview?.link} preview={preview} open={open === "playlist"} onClose={() => setOpen(null)} />
    </section>
  );
}

const MODELS = [
  { id: "resumao", label: "Resumão", bg: "bg-[radial-gradient(120%_50%_at_50%_0%,#4c007e,#0f0023_60%)]" },
  { id: "top5", label: "Top 5", bg: "bg-gradient-to-b from-primary-950 to-bg" },
  { id: "poster", label: "Pôster", bg: "bg-[#c6ff4a]" },
  { id: "update", label: "Chart update", bg: "bg-black" },
] as const;

/** "Compartilhar em imagem": prévia à esquerda, escolhas à direita. */
export function ShareImageDialog({ preview: summary, open, onClose }: { preview: SharePreview | null; open: boolean; onClose: () => void }) {
  const members = summary?.people ?? [];
  const [model, setModel] = useState<string>("resumao");
  const [format, setFormat] = useState<"vertical" | "horizontal">("vertical");
  const [show, setShow] = useState({ name: true, plays: true, members: false });
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${summary.link}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={summary ? (summary.special ? `Compartilhar ${summary.special.name}` : `Compartilhar a semana #${summary.weekNumber}`) : "Compartilhar"} className="max-w-4xl! p-0! [&>div:first-child]:border-b [&>div:first-child]:border-white/10 [&>div:first-child]:px-6 [&>div:first-child]:py-5 [&>div:last-child]:mt-0!">
      {!summary ? (
        <p className="p-6 text-body3 text-fg-muted">Ainda não há nenhuma semana fechada para compartilhar.</p>
      ) : (
        <div className="grid text-left md:grid-cols-[1fr_20rem]">
          <div className="flex min-h-[28rem] items-center justify-center bg-[repeating-conic-gradient(#1a0136_0_25%,#14002b_0_50%)] bg-[length:22px_22px] p-6">
            <div
              className={cn(
                "flex flex-col rounded-xl bg-[radial-gradient(120%_50%_at_50%_0%,#4c007e,#0f0023_60%)] p-4 shadow-[0_24px_50px_-16px_#000]",
                format === "vertical" ? "h-[26rem] w-[14.5rem]" : "h-[13rem] w-full max-w-[26rem]",
              )}
            >
              <div className="flex items-center justify-between">
                <Logo className="text-sm!" />
                {show.members ? <AvatarStack people={members} size="xs" max={4} label={`${members.length} membros`} /> : null}
              </div>
              {show.name ? <p className={cn("font-display leading-none font-extrabold", format === "vertical" ? "mt-3 text-[1.5rem]" : "mt-2 text-lg")}>{summary.title}</p> : null}
              <p className="mt-1 font-mono text-xs text-fg-muted">
                {summary.special
                  ? `Chart especial ${summary.special.name} · ${summary.special.range}`
                  : `Semana #${summary.weekNumber} · ${formatWeekRange(summary.week.start, summary.week.end)}`}
              </p>
              <div className={cn("mt-3 gap-2", format === "vertical" ? "flex flex-col" : "grid grid-cols-3")}>
                {CATEGORIES.map((c) => {
                  const top = summary.top[c];
                  return (
                    <div key={c} className={cn("rounded-lg bg-white/5 p-1.5", format === "vertical" ? "grid grid-cols-[4.5rem_1fr] items-center gap-2.5" : "flex flex-col gap-1.5")}>
                      <CoverImage src={top?.item.imageUrl} alt={top?.item.name ?? TOP_LABEL[c]} category={c} className={cn("rounded-md", format === "vertical" ? "w-[4.5rem]" : "w-full max-h-16")} />
                      <div className="min-w-0">
                        <p className="text-xs font-bold tracking-wide text-primary-300 uppercase">{TOP_LABEL[c]}</p>
                        <p className="truncate text-label2 font-extrabold">{top?.item.name ?? "–"}</p>
                        {show.plays && top ? <p className="truncate text-xs text-fg-muted">{formatNumber(top.plays)} plays</p> : null}
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="mt-auto flex justify-between pt-2 font-mono text-xs text-fg-muted">
                <span>{show.plays && summary.totalPlays !== null ? `${formatNumber(summary.totalPlays)} plays` : ""}</span>
                <span>univer25</span>
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-5 border-t border-white/10 p-6 md:border-t-0 md:border-l">
            <fieldset>
              <legend className="mb-2 text-label1">Modelo</legend>
              <div className="grid grid-cols-4 gap-2">
                {MODELS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setModel(m.id)}
                    aria-pressed={model === m.id}
                    className={cn("flex flex-col items-center gap-1 text-xs", model === m.id ? "text-fg" : "text-fg-muted")}
                  >
                    <span className={cn("block aspect-[9/16] w-full rounded-md border-2", m.bg, model === m.id ? "border-secondary-500" : "border-transparent")} />
                    {m.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <div>
              <p className="mb-2 text-label1">Formato</p>
              <SegmentedControl
                label="Formato da imagem"
                size="sm"
                value={format}
                onChange={setFormat}
                options={[
                  { value: "vertical", label: "Vertical (stories)" },
                  { value: "horizontal", label: "Horizontal" },
                ]}
              />
            </div>
            <div className="flex flex-col gap-3">
              <p className="text-label1">Mostrar</p>
              <ShowOption label="Nome" checked={show.name} onChange={(v) => setShow({ ...show, name: v })} />
              <ShowOption label="Plays" checked={show.plays} onChange={(v) => setShow({ ...show, plays: v })} />
              <ShowOption label="Fotos" checked={show.members} onChange={(v) => setShow({ ...show, members: v })} />
            </div>
            <div className="mt-auto flex flex-col gap-2">
              <Button disabled title="Em teste: a imagem ainda não é gerada">
                Baixar imagem
              </Button>
              <Button variant="ghost" onClick={copyLink}>
                {copied ? "Link copiado" : summary.special ? "Copiar link do especial" : "Copiar link da semana"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

/** Linha "rótulo + interruptor" da lista Mostrar. */
function ShowOption({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 text-body3">
      <span aria-hidden>{label}</span>
      <Switch label={label} checked={checked} onChange={onChange} />
    </div>
  );
}

const SERVICES = [
  { id: "spotify", label: "Spotify", dot: "bg-[#1ED760]" },
  { id: "apple", label: "Apple Music", dot: "bg-[#fa243c]" },
  { id: "youtube", label: "YouTube Music", dot: "bg-[#ff0000]" },
] as const;

/** "Transformar em playlist": só a parte das escolhas (o funcionamento fica para depois). */
function PlaylistDialog({ preview: summary, open, onClose }: { preview: SharePreview | null; open: boolean; onClose: () => void }) {
  const [service, setService] = useState<string>("spotify");
  const [name, setName] = useState(summary ? `${summary.title} · ${summary.special ? summary.special.name : `Semana #${summary.weekNumber}`}` : "Meu chart");
  const [update, setUpdate] = useState<"once" | "weekly">("once");
  return (
    <Modal open={open} onClose={onClose} title="Transformar em playlist" className="max-w-xl!">
      <div className="flex flex-col gap-5 text-left">
        <fieldset>
          <legend className="mb-2 text-label1">Serviço</legend>
          <div className="grid grid-cols-3 gap-2">
            {SERVICES.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={service === s.id}
                onClick={() => setService(s.id)}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-3 py-3 text-left text-label2 font-semibold",
                  service === s.id ? "border-2 border-secondary-500" : "border border-fg-muted/40 hover:border-fg",
                )}
              >
                <span aria-hidden className={cn("size-5 shrink-0 rounded-full", s.dot)} />
                {s.label}
              </button>
            ))}
          </div>
        </fieldset>
        <TextField label="Nome da playlist" value={name} onChange={(e) => setName(e.target.value)} />
        {summary?.special ? (
          <p className="text-label2 text-fg-muted">Playlist fixa com o chart especial {summary.special.name}.</p>
        ) : (
        <div>
          <p className="mb-2 text-label1">Atualização</p>
          <SegmentedControl
            label="Atualização da playlist"
            size="sm"
            value={update}
            onChange={setUpdate}
            options={[
              { value: "once", label: "Só esta semana" },
              { value: "weekly", label: "Toda sexta" },
            ]}
          />
        </div>
        )}
        <Button disabled title="Em teste: a playlist ainda não é criada">
          Criar playlist
        </Button>
        <p className="text-center text-label2 text-fg-muted">Em teste: a criação da playlist ainda não está ligada.</p>
      </div>
    </Modal>
  );
}
