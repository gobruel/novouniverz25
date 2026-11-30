import { AccountHeader } from "@/components/layout/AccountHeader";
import { Footer } from "@/components/layout/Footer";
import { Alert } from "@/components/ui/Alert";
import { LEGAL_NOTICE, type LegalDoc } from "@/data/legal-texts";

/** Termos e Privacidade da versão de teste (textos em src/data/legal-texts.ts). */
export function LegalPage({ doc }: { doc: LegalDoc }) {
  return (
    <>
      <AccountHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-12 pb-20 sm:px-8 lg:pt-20">
        <h1 className="font-display text-[2.25rem] leading-tight font-extrabold sm:text-[3rem]">{doc.title}</h1>
        <p className="mt-2 text-body3 text-fg/70">Atualizado em {doc.updatedAt}</p>
        <Alert tone="warning" className="mt-6">
          {LEGAL_NOTICE.title}
          <span className="mt-1 block font-normal">{LEGAL_NOTICE.body}</span>
        </Alert>
        <div className="mt-10 flex flex-col gap-8">
          {doc.sections.map((s) => (
            <section key={s.heading}>
              <h2 className="text-body1 font-extrabold">{s.heading}</h2>
              <div className="mt-2 space-y-2 text-body3 text-fg/90">
                {s.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
