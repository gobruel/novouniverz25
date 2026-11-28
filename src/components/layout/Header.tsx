import Link from "next/link";
import type { ReactNode } from "react";
import { Bell, Sun } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { buttonClasses } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { cn } from "@/lib/cn";

/**
 * Cabeçalho (cabeçalho.jpeg / home.jpeg).
 * - "app": telas logadas; recebe o seletor de grupo em `actions` e o avatar em `avatar`.
 * - "public": Landing; tema + botão Login.
 * Tema claro e notificações ainda não existem na fase 1: aparecem desabilitados.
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
    <header className="relative z-10 border-b border-white/5 bg-bg">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-3 px-4 sm:h-24 sm:px-8">
        <Link href={homeHref} aria-label="UNIVER25, início" className="shrink-0">
          <Logo className="text-2xl sm:text-[1.75rem]" />
        </Link>
        <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:gap-3">
          {actions}
          {/* Wrapper: o display do IconButton venceria o "hidden" na mesma lista de classes. */}
          <span className="hidden sm:contents">
            <IconButton label="Tema claro (em breve)" icon={<Sun size={18} />} disabled />
          </span>
          {variant === "app" ? (
            // Desabilitado: some no celular para o seletor de grupo caber.
            <span className="hidden sm:contents">
              <IconButton label="Notificações (em breve)" icon={<Bell size={18} />} disabled />
            </span>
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
