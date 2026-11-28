import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { NotificationsBell } from "./NotificationsBell";

/**
 * Cabeçalho (cabeçalho.jpeg / home.jpeg).
 * - "app": telas logadas; recebe o seletor de grupo em `actions` e o avatar em `avatar`.
 * - "public": Landing; tema + botão Login.
 * Tema claro ainda não existe (redesign: o botão desabilitado saiu; o visual está em proposta-5). O sino só aparece com sessão (avatar presente).
 */
export function Header({
  actions,
  avatar,
  variant = "app",
  homeHref = "/",
}: {
  actions?: ReactNode;
  /** Avatar do usuário: fica por último, depois de tema e notificações (cabeçalho.jpeg). */
  avatar?: ReactNode;
  variant?: "app" | "public";
  homeHref?: string;
}) {
  return (
    <header className="relative z-10 border-b border-border bg-bg">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:h-20 sm:px-8">
        <Link href={homeHref} aria-label="UNIVER25, início" className="shrink-0">
          <Logo className="text-2xl sm:text-[1.75rem]" />
        </Link>
        <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:gap-3">
          {actions}
          {variant === "app" ? (
            avatar ? <NotificationsBell /> : null
          ) : (
            <Link href="/entrar" className={cn(buttonClasses("ghost", "md"), "px-7")}>
              Login
            </Link>
          )}
          {avatar}
        </div>
      </div>
    </header>
  );
}
