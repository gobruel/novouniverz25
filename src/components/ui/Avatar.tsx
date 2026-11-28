"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

export interface AvatarPerson {
  id: string;
  displayName: string;
  avatarColor: string;
  avatarUrl?: string | null;
  removed?: boolean;
}

const sizes = { xs: "size-6 text-[9px]", sm: "size-8 text-[11px]", md: "size-11 text-sm", lg: "size-16 text-lg" };

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

/**
 * Avatar redondo. Sem imagem (ou com imagem quebrada) mostra as iniciais
 * sobre a cor do avatar. Os avatares ilustrados do Figma ainda não foram
 * exportados como arquivos.
 */
export function Avatar({ person, size = "md", className }: { person: AvatarPerson; size?: keyof typeof sizes; className?: string }) {
  const [broken, setBroken] = useState(false);
  const name = person.removed ? "Usuário removido" : person.displayName;
  const showImage = person.avatarUrl && !broken && !person.removed;

  return (
    <span
      title={name}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold text-neutral-950 ring-2 ring-bg",
        sizes[size],
        className,
      )}
      style={{ backgroundColor: person.removed ? "#828282" : person.avatarColor }}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={person.avatarUrl!} alt="" className="block size-full object-cover" onError={() => setBroken(true)} />
      ) : (
        <span aria-hidden>{person.removed ? "?" : initials(name)}</span>
      )}
      <span className="sr-only">{name}</span>
    </span>
  );
}

/** Pilha de avatares sobrepostos, com "+N" ao passar do limite. */
export function AvatarStack({
  people,
  max = 7,
  size = "sm",
  label,
}: {
  people: AvatarPerson[];
  max?: number;
  size?: keyof typeof sizes;
  label?: string;
}) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <span role="group" aria-label={label} className="inline-flex items-center">
      {shown.map((p, i) => (
        <Avatar key={p.id} person={p} size={size} className={i > 0 ? "-ml-2" : undefined} />
      ))}
      {rest > 0 ? (
        <span
          className={cn(
            "-ml-2 inline-flex items-center justify-center rounded-full bg-surface-strong font-bold text-fg ring-2 ring-bg",
            sizes[size],
          )}
        >
          +{rest}
        </span>
      ) : null}
    </span>
  );
}
