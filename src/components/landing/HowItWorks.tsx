"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, Crown, Trophy } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CoverImage } from "@/components/ui/CoverImage";
import { MovementBadge } from "@/components/ui/MovementBadge";
import { Stat } from "@/components/ui/Stat";
import { Tag } from "@/components/ui/Tag";
import { getItem } from "@/data/repository";
import { demoPreview, howItWorks, type HowItWorksTopic } from "@/data/landing";
import { cn } from "@/lib/cn";

const icons = { top: Trophy, history: CalendarDays, winner: Crown };

/** Seção explicativa: o tópico selecionado troca o texto e a imagem (mapa-de-telas › Landing). */
export function HowItWorks() {
  const [active, setActive] = useState<HowItWorksTopic["id"]>("top");
  const baseId = useId();

  return (
    <section id="como-funciona" aria-labelledby={`${baseId}-title`} className="scroll-mt-8 px-4 py-20 sm:px-8 sm:py-28">
      <p className="text-center font-mono text-label2 tracking-[0.2em] text-primary-200 uppercase">{howItWorks.eyebrow}</p>
      <h2 id={`${baseId}-title`} className="mt-3 text-center font-display text-[2rem] leading-tight font-extrabold sm:text-[2.5rem]">
        {howItWorks.titleLine1}
        <br />
        {howItWorks.titleLine2}
        <em className="bg-gradient-to-r from-primary-200 to-primary-500 bg-clip-text text-transparent">{howItWorks.titleHighlight}</em>
      </h2>

      <div className="mx-auto mt-14 grid max-w-5xl items-center gap-10 md:grid-cols-[1.1fr_1fr] md:gap-14">
        <Card tone="glow" className="order-2 overflow-hidden p-5 sm:p-6 md:order-1" aria-live="polite">
          <TopicPreview id={active} />
        </Card>

        <ul className="order-1 flex flex-col md:order-2">
          {howItWorks.topics.map((topic) => {
            const Icon = icons[topic.id];
            const open = topic.id === active;
            const panelId = `${baseId}-${topic.id}`;
            return (
              <li key={topic.id} className={cn("border-l-2 py-1 pl-5 transition-colors", open ? "border-primary-500" : "border-transparent")}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => setActive(topic.id)}
                    className="flex w-full items-center gap-3 py-3 text-left text-body2 font-bold hover:text-secondary-200"
                  >
                    <Icon aria-hidden size={20} className={open ? "text-secondary-500" : "text-fg"} />
                    {topic.title}
                  </button>
                </h3>
                <div id={panelId} hidden={!open} className="pb-4 pl-8 text-body3 text-fg/85">
                  {topic.body}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-16 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-10">
        <Link href={howItWorks.bottomCtas.primary.href} className={buttonClasses("primary", "lg")}>
          {howItWorks.bottomCtas.primary.label}
        </Link>
        <Link href={howItWorks.bottomCtas.secondary.href} className={buttonClasses("outline", "lg")}>
          {howItWorks.bottomCtas.secondary.label}
        </Link>
      </div>
    </section>
  );
}

function TopicPreview({ id }: { id: HowItWorksTopic["id"] }) {
  if (id === "top") {
    return (
      <div aria-hidden>
        <Tag className="text-[10px]">Resumo</Tag>
        <p className="mt-2 text-h4">Semana #{demoPreview.weekNumber}</p>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {demoPreview.weekTops.map(({ label, itemId, category }) => {
            const item = getItem(itemId)!;
            return (
              <div key={label} className="flex min-w-0 flex-col gap-1.5">
                <Tag className="w-fit px-2 py-0.5 text-[9px]">{label}</Tag>
                <CoverImage category={category} alt={item.name} src={item.imageUrl} />
                <span className="truncate text-label3">{item.name}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (id === "history") {
    const item = getItem(demoPreview.chartRun.itemId)!;
    return (
      <div aria-hidden>
        <div className="flex items-center gap-3">
          <span className="inline-flex size-7 items-center justify-center rounded-full border border-fg-muted/50">
            <ArrowLeft size={14} />
          </span>
          <span className="text-h4">
            Semana <span className="text-primary-500">#{demoPreview.weekNumber - 3}</span>
          </span>
          <span className="inline-flex size-7 items-center justify-center rounded-full border border-fg-muted/50">
            <ArrowRight size={14} />
          </span>
        </div>
        <div className="mt-5 flex items-center gap-3">
          <CoverImage category="artist" alt={item.name} src={item.imageUrl} className="w-14" />
          <div>
            <p className="text-body2">{item.name}</p>
            <p className="font-mono text-label2 text-fg-muted">Chart Run</p>
          </div>
        </div>
        <ol className="mt-4 grid grid-cols-8 gap-1.5">
          {demoPreview.chartRun.run.map((pos, i) => (
            <li
              key={i}
              className={cn(
                "flex aspect-square items-center justify-center rounded-md text-label3",
                pos === null ? "bg-white/5 text-fg-muted" : pos === 1 ? "bg-secondary-500 text-neutral-950" : "bg-primary-700",
              )}
            >
              {pos ?? "–"}
            </li>
          ))}
        </ol>
      </div>
    );
  }

  const row = demoPreview.rows[0];
  const item = getItem(row.itemId)!;
  return (
    <div aria-hidden className="flex flex-col items-center text-center">
      <Crown size={28} className="text-move-new" />
      <CoverImage category="artist" alt={item.name} src={item.imageUrl} className="mt-3 w-28" />
      <p className="mt-3 text-h4">{item.name}</p>
      <div className="mt-1 flex items-center gap-2">
        <span className="text-label1 font-black">#1</span>
        <MovementBadge movement={row.movement} delta={row.delta} />
      </div>
      <div className="mt-4 flex gap-8">
        <Stat value={row.points} label="Pontos" />
        <Stat value={row.plays} label="Plays" />
      </div>
    </div>
  );
}
