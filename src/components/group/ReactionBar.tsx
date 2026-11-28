"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Popover } from "@/components/ui/Popover";
import { REACTIONS, reactionLabel } from "@/data/reactions";
import type { ReactionCount } from "@/domain/feed-rules";
import { cn } from "@/lib/cn";

/**
 * Reações em pílulas (grupo - feed.jpeg e interação do item): emoji + contagem;
 * clicar liga ou desliga a sua. O "+" abre os 8 emojis.
 */
export function ReactionBar({ reactions, onToggle, label }: { reactions: ReactionCount[]; onToggle: (emoji: string) => void; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <ul aria-label={`Reações ${label}`} className="flex flex-wrap gap-2">
      {reactions.map((r) => (
        <li key={r.emoji}>
          <button
            type="button"
            aria-pressed={r.mine}
            onClick={() => onToggle(r.emoji)}
            title={reactionLabel(r.emoji)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-label2 font-bold tabular-nums transition-colors",
              r.mine ? "border-secondary-500 bg-secondary-500/10" : "border-fg-muted/40 hover:border-fg",
            )}
          >
            <span aria-hidden>{r.emoji}</span>
            {r.count}
            <span className="sr-only">
              {r.count === 1 ? "reação" : "reações"} {reactionLabel(r.emoji)}
              {r.mine ? ", incluindo a sua" : ""}
            </span>
          </button>
        </li>
      ))}
      <li>
        <Popover
          open={open}
          onOpenChange={setOpen}
          label="Escolher reação"
          align="start"
          // Largura própria: o painel se ancora no "+" (36 px) e, com w-auto, espremia os 8 emojis.
          width="w-max"
          className="p-2!"
          trigger={(props) => (
            <button
              type="button"
              {...props}
              aria-label="Reagir"
              className="inline-flex size-8 items-center justify-center rounded-full border border-fg-muted/40 text-fg-muted hover:border-fg hover:text-fg"
            >
              <Plus aria-hidden size={14} />
            </button>
          )}
        >
          <div className="grid grid-cols-4 gap-1 sm:grid-cols-8">
            {REACTIONS.map((r) => {
              const mine = reactions.some((x) => x.emoji === r.emoji && x.mine);
              return (
                <button
                  key={r.emoji}
                  type="button"
                  aria-pressed={mine}
                  aria-label={r.label}
                  title={r.label}
                  onClick={() => {
                    onToggle(r.emoji);
                    setOpen(false);
                  }}
                  className={cn("flex size-10 items-center justify-center rounded-xl text-xl hover:bg-white/10", mine && "bg-secondary-500/15")}
                >
                  <span aria-hidden>{r.emoji}</span>
                </button>
              );
            })}
          </div>
        </Popover>
      </li>
    </ul>
  );
}
