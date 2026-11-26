import Link from "next/link";
import type { ReactNode } from "react";
import { Bell, Sun } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { buttonClasses } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { cn } from "@/lib/cn";

/**
 * Cabeçalho (cabeçalho.jpeg / home.jpeg).
 * - "app": telas logadas; recebe o seletor de grupo e o avatar em `actions`.
 * - "public": Landing; tema + botão Login.
 * Tema claro e notificações ainda não existem na fase 1: aparecem desabilitados.
 */
export function Header({
  actions,
  variant = "app",
  homeHref = "/",
}: {
  actions?: ReactNode;
  variant?: "app" | "public";
  homeHref?: string;
}) {
  return (
    <header className="relative z-10 border-b border-white/5 bg-bg">
      <span aria-hidden className="absolute top-0 left-0 h-1.5 w-14 bg-primary-500" />
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-3 px-4 sm:h-24 sm:px-8">
        <Link href={homeHref} aria-label="UNIVER25, início" className="shrink-0">
          <Logo className="text-2xl sm:text-[1.75rem]" />
        </Link>
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {actions}
          <IconButton label="Tema claro (em breve)" icon={<Sun size={18} />} disabled className="hidden sm:inline-flex" />
          {variant === "app" ? (
            <IconButton label="Notificações (em breve)" icon={<Bell size={18} />} disabled />
          ) : (
            <Link href="/entrar" className={cn(buttonClasses("ghost", "md"), "px-7")}>
              Login
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
