"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { applyTheme, readTheme } from "./theme";

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** Alterna entre o escuro e o Névoa (claro). */
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "escuro" as const);
  const light = theme === "nevoa";
  const label = light ? "Usar o tema escuro" : "Usar o tema claro (Névoa)";
  return (
    <IconButton
      label={label}
      title={label}
      icon={light ? <Moon size={18} /> : <Sun size={18} />}
      onClick={() => {
        applyTheme(light ? "escuro" : "nevoa");
        listeners.forEach((fn) => fn());
      }}
    />
  );
}
