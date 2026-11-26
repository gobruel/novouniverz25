"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

type Phase = "idle" | "loading" | "done";

const START_EVENT = "univer25:page-loading";

/** Para navegações feitas por código (router.push): avisa a barra que começou. */
export function startPageLoading() {
  window.dispatchEvent(new Event(START_EVENT));
}

/**
 * Barra roxa no topo (cabeçalho.jpeg): indica que a página toda está
 * carregando. Não é decorativa: só aparece durante a navegação.
 * Começa no clique de um link interno para outra rota e termina quando
 * a rota muda.
 */
export function PageLoadingBar() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastPath = useRef(pathname);

  useEffect(() => {
    function start() {
      if (timer.current) clearInterval(timer.current);
      setPhase("loading");
      setProgress(8);
      // Avança devagar até ~85% enquanto espera a rota nova.
      timer.current = setInterval(() => setProgress((p) => (p < 85 ? p + (85 - p) * 0.12 : p)), 200);
    }

    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as Element | null)?.closest?.("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return; // âncoras e mesma página
      start();
    }

    document.addEventListener("click", onClick, true);
    window.addEventListener(START_EVENT, start);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener(START_EVENT, start);
    };
  }, []);

  // Rota nova renderizada: completa e some.
  useEffect(() => {
    if (pathname === lastPath.current) return;
    lastPath.current = pathname;
    if (timer.current) clearInterval(timer.current);
    setProgress(100);
    setPhase("done");
    const t = setTimeout(() => {
      setPhase("idle");
      setProgress(0);
    }, 350);
    return () => clearTimeout(t);
  }, [pathname]);

  if (phase === "idle") return null;

  return (
    <div
      role="progressbar"
      aria-label="Carregando página"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress)}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-1.5"
    >
      <div
        className={cn(
          "h-full bg-primary-500 shadow-[0_0_10px] shadow-primary-500 transition-[width,opacity] duration-200 ease-out",
          phase === "done" && "opacity-0 delay-150",
        )}
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
