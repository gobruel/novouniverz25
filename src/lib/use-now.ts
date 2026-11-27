"use client";

import { useSyncExternalStore } from "react";

/**
 * Hora atual que avança a cada `intervalMs` (só no navegador; no servidor, null).
 * O valor só muda quando o intervalo passa, para não renderizar à toa.
 */
export function useNow(intervalMs = 30_000): Date | null {
  const tick = useSyncExternalStore(
    (onChange) => {
      const id = setInterval(onChange, intervalMs);
      return () => clearInterval(id);
    },
    () => Math.floor(Date.now() / intervalMs),
    () => null,
  );
  return tick === null ? null : new Date(tick * intervalMs);
}
