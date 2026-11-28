"use client";

import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null; // Sem acesso ao armazenamento (modo privado etc.).
  }
}

/**
 * Liga/desliga lembrado no navegador (localStorage). No pré-render vale o
 * padrão; no navegador, o que a pessoa escolheu da última vez.
 */
export function useStoredToggle(key: string, initial: boolean): [boolean, () => void] {
  const saved = useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    () => read(key),
    () => null,
  );
  const value = saved === "1" ? true : saved === "0" ? false : initial;

  const toggle = useCallback(() => {
    try {
      window.localStorage.setItem(key, value ? "0" : "1");
    } catch {
      // Ignora: a escolha não fica guardada.
    }
    listeners.forEach((l) => l());
  }, [key, value]);

  return [value, toggle];
}
