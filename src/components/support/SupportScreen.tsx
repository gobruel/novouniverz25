"use client";

import { useState } from "react";
import { BookOpen, LifeBuoy, Plus } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { faq } from "@/data/support";

type SupportTab = "faq" | "tutoriais" | "ticket";

const TABS: { value: SupportTab; label: string }[] = [
  { value: "faq", label: "FAQ" },
  { value: "tutoriais", label: "Tutoriais" },
  { value: "ticket", label: "Abrir ticket" },
];

/** Suporte (suporte.jpeg): FAQ em acordeão; Tutoriais e ticket chegam na Fase 3. */
export function SupportScreen() {
  const [tab, setTab] = useState<SupportTab>("faq");
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-12 pb-20 sm:px-8 lg:px-16 lg:pt-20">
      <h1 className="font-display text-[2.25rem] leading-tight font-extrabold sm:text-[3.5rem]">Como podemos ajudar?</h1>
      <p className="mt-2 text-body1 text-fg/90">FAQ, tutoriais e abertura de ticket.</p>

      <div className="mt-10">
        <SegmentedControl label="Seções do suporte" options={TABS} value={tab} onChange={setTab} size="sm" />
      </div>

      <div className="mt-10 max-w-4xl">
        {tab === "faq" ? (
          <ul className="flex flex-col gap-4">
            {faq.map((item) => (
              <li key={item.id}>
                <details className="group rounded-2xl border border-fg-muted/50 open:border-fg-muted">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-6 py-5 font-display text-body1 font-bold sm:px-9 [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <Plus aria-hidden size={22} className="shrink-0 transition-transform group-open:rotate-45" />
                  </summary>
                  <div className="space-y-3 px-6 pb-6 text-body3 text-fg/90 sm:px-9">
                    {item.answer.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </div>
                </details>
              </li>
            ))}
          </ul>
        ) : tab === "tutoriais" ? (
          <EmptyState icon={<BookOpen size={36} />} title="Tutoriais em breve" description="Os guias passo a passo chegam numa próxima fase. Enquanto isso, o FAQ cobre o básico." />
        ) : (
          <EmptyState
            icon={<LifeBuoy size={36} />}
            title="Abertura de ticket em breve"
            description="O canal de atendimento ainda está sendo definido. Por enquanto, veja se o FAQ responde a sua dúvida."
          />
        )}
      </div>
    </main>
  );
}
