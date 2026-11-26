"use client";

import { useState } from "react";
import { Disc3, Mic2, Music } from "lucide-react";
import type { Category } from "@/domain/types";
import { cn } from "@/lib/cn";

const fallbackIcon = { artist: Mic2, track: Music, album: Disc3 };

/**
 * Capa de artista/música/álbum. Quando a imagem falta ou quebra,
 * mostra um fallback visual sem quebrar o layout.
 */
export function CoverImage({
  src,
  alt,
  category,
  className,
}: {
  src?: string | null;
  alt: string;
  category: Category;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const Icon = fallbackIcon[category];

  return (
    <span className={cn("relative block aspect-square shrink-0 overflow-hidden rounded-xl bg-surface", className)}>
      {src && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading="lazy" className="size-full object-cover" onError={() => setBroken(true)} />
      ) : (
        <span
          role="img"
          aria-label={`${alt} (imagem indisponível)`}
          className="flex size-full items-center justify-center bg-gradient-to-br from-primary-700 to-primary-950 text-primary-200"
        >
          <Icon aria-hidden className="size-1/3" strokeWidth={1.5} />
        </span>
      )}
    </span>
  );
}
