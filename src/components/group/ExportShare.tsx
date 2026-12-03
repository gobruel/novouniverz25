"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { CATEGORIES, getLatestGroupSummary } from "@/data/group-summary";
import { listActiveMembers } from "@/data/repository";
import type { Category, Group, MusicItem, User } from "@/domain/types";
import { profileSummary } from "@/data/personal-chart";
import { getItem, getUserWeeklyRanking } from "@/data/repository";
import { brDay, periodTitle, readSpecialChart } from "@/data/special-charts";
import type { SpecialPeriod } from "@/domain/special-charts";

/*
 * Exportar e compartilhar: no lançamento só "Copiar link" (decidido em 29/11/2026).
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
    link: `/grupo/${group.slug}?semana=${s.weekNumber}`,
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
 * O card roxo; serve ao grupo e ao perfil. No lançamento só "Copiar link" funciona;
 * imagem e playlist ficam "Em breve" (regras › Exportar e Playlist, adiados em 29/11/2026).
 */
export function ExportShareBox({ preview }: { preview: SharePreview | null }) {
  const { copied, copy } = useCopyLink(preview);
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
      <p className="mt-2 text-xs text-fg-muted">Imagem e playlist: em breve.</p>
      <span aria-live="polite" className="sr-only">
        {copied ? "Link copiado" : ""}
      </span>
    </section>
  );
}

/** Janela "Compartilhar" do chart: por enquanto, só o link. */
export function ShareImageDialog({ preview, open, onClose }: { preview: SharePreview | null; open: boolean; onClose: () => void }) {
  const { copied, copy } = useCopyLink(preview);
  // Título curto (cabia em duas linhas); a semana ou o especial vai no texto.
  const what = preview ? (preview.special ? preview.special.name : `a semana #${preview.weekNumber}`) : null;
  return (
    <Modal open={open} onClose={onClose} title="Compartilhar" className="max-w-md!">
      {!preview ? (
        <p className="text-body3 text-fg-muted">Ainda não há nenhuma semana fechada para compartilhar.</p>
      ) : (
        <div className="flex flex-col gap-3 text-left">
          <p className="text-body3 text-fg/90">Copie o link de {what} e mande para quem quiser ver o chart.</p>
          <Button icon={copied ? <Check aria-hidden size={16} /> : <Link2 aria-hidden size={16} />} onClick={copy}>
            {copyLabel(preview, copied)}
          </Button>
          <p className="text-center text-label2 text-fg-muted">Imagem e playlist: em breve.</p>
          <span aria-live="polite" className="sr-only">
            {copied ? "Link copiado" : ""}
          </span>
        </div>
      )}
    </Modal>
  );
}
