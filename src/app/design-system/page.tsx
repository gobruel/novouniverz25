import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { DesignSystemShowcase } from "./Showcase";

export const metadata: Metadata = { title: "Design system · UNIVER25", robots: { index: false } };

/** Página interna de componentes (prioridades.md › Fase 0). Só em desenvolvimento (npm run dev). */
export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-8">
        <h1 className="text-h1">Design system</h1>
        <p className="mt-2 text-body3 text-fg-muted">Referência interna dos tokens e componentes. Não é uma tela do produto.</p>
        <DesignSystemShowcase />
      </main>
      <Footer />
    </>
  );
}
