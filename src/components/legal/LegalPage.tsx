import type { ReactNode } from "react";
import { AccountHeader } from "@/components/layout/AccountHeader";
import { Footer } from "@/components/layout/Footer";
import { Alert } from "@/components/ui/Alert";

/**
 * Termos e Privacidade provisórios: resumem as regras já decididas
 * (regras-do-univer25.md › Privacidade e exclusão). O texto final depende de
 * revisão jurídica antes do lançamento (LGPD).
 */
export function LegalPage({ title, sections }: { title: string; sections: { heading: string; body: ReactNode }[] }) {
  return (
    <>
      <AccountHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-12 pb-20 sm:px-8 lg:pt-20">
        <h1 className="font-display text-[2.25rem] leading-tight font-extrabold sm:text-[3rem]">{title}</h1>
        <Alert tone="warning" className="mt-6">
          Versão provisória.
          <span className="mt-1 block font-normal">
            Este é um resumo das regras do UNIVER25 em construção. O texto final passa por revisão jurídica antes do
            lançamento.
          </span>
        </Alert>
        <div className="mt-10 flex flex-col gap-8">
          {sections.map((s) => (
            <section key={s.heading}>
              <h2 className="font-display text-body1 font-extrabold">{s.heading}</h2>
              <div className="mt-2 space-y-2 text-body3 text-fg/90">{s.body}</div>
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
