import Link from "next/link";
import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Footer } from "@/components/layout/Footer";

/**
 * Layout dos fluxos de autenticação (fluxo de autenticação 1–4.jpeg):
 * arte em gradiente à esquerda e formulário à direita. No celular a arte
 * vira uma faixa curta no topo.
 */
export function AuthShell({ children, closeHref = "/" }: { children: ReactNode; closeHref?: string }) {
  return (
    <>
      <div className="grid flex-1 md:grid-cols-2">
        <AuthArt />
        <main className="relative flex items-start justify-center px-4 pt-20 pb-16 sm:px-8 md:items-center md:py-24">
          <Link
            href={closeHref}
            aria-label="Fechar e voltar ao início"
            className="absolute top-5 right-4 inline-flex size-11 items-center justify-center rounded-full border border-secondary-500 text-secondary-500 hover:bg-secondary-500/10 sm:top-8 sm:right-8 md:size-12"
          >
            <X size={20} />
          </Link>
          <div className="w-full max-w-md">{children}</div>
        </main>
      </div>
      <Footer />
    </>
  );
}

function AuthArt() {
  return (
    <div
      aria-hidden
      className="relative flex h-40 items-center justify-center overflow-hidden md:h-auto md:min-h-[640px]"
      style={{
        background: [
          "radial-gradient(45% 30% at 30% 22%, #8a00c9 0%, transparent 70%)",
          "radial-gradient(40% 35% at 80% 20%, #d9ffb0 0%, transparent 70%)",
          "radial-gradient(45% 40% at 10% 60%, #a0ff3f 0%, transparent 70%)",
          "radial-gradient(40% 25% at 70% 75%, #3a0080 0%, transparent 75%)",
          "radial-gradient(60% 40% at 50% 100%, #79c94a 0%, transparent 70%)",
          "radial-gradient(40% 30% at 50% 0%, #f39a9a 0%, transparent 70%)",
          "linear-gradient(135deg, #b100b8 0%, #8ad06e 50%, #5a00b5 100%)",
        ].join(","),
      }}
    >
      <Logo className="text-4xl drop-shadow-lg sm:text-5xl md:text-6xl" />
    </div>
  );
}

/** Título + texto de apoio padrão dos formulários. */
export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-[2.25rem] leading-tight font-semibold tracking-wide">{title}</h1>
      {children ? <div className="mt-2 text-body3 text-fg/90 sm:text-base">{children}</div> : null}
    </div>
  );
}

export const authLinkClass = "font-medium text-secondary-500 underline-offset-2 hover:underline";
