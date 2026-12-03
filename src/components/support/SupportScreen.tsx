"use client";

import { useState } from "react";
import { LifeBuoy, Plus } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { faq, tutorials } from "@/data/support";

type SupportTab = "faq" | "tutoriais" | "ticket";

const TABS: { value: SupportTab; label: string }[] = [
  { value: "faq", label: "FAQ" },
  { value: "tutoriais", label: "Tutoriais" },
  { value: "ticket", label: "Abrir ticket" },
];

/** Suporte (suporte.jpeg): FAQ e Tutoriais em acordeão; o ticket fica para depois. */
export function SupportScreen() {
  const [tab, setTab] = useState<SupportTab>("faq");
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-12 pb-20 sm:px-8 lg:px-16 lg:pt-20">
      <h1 className="font-display text-[2.25rem] leading-tight font-extrabold sm:text-[3.5rem]">Como podemos ajudar?</h1>
      <p className="mt-2 text-body1 text-fg/90">FAQ, tutoriais e abertura de ticket.</p>

      <div className="mt-10">
        <SegmentedControl label="Seções do suporte" options={TABS} value={tab} onChange={setTab} />
      </div>

      <div className="mt-10 max-w-4xl">
        {tab === "faq" ? (
          <ul className="flex flex-col gap-4">
            {faq.map((item) => (
              <li key={item.id}>
                <details className="group rounded-2xl border border-fg-muted/50 open:border-fg-muted">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-6 py-5 text-body1 font-bold sm:px-9 [&::-webkit-details-marker]:hidden">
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
          <ul className="flex flex-col gap-4">
            {tutorials.map((t) => (
              <li key={t.id}>
                <details className="group rounded-2xl border border-fg-muted/50 open:border-fg-muted">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-6 py-5 text-body1 font-bold sm:px-9 [&::-webkit-details-marker]:hidden">
                    {t.title}
                    <Plus aria-hidden size={22} className="shrink-0 transition-transform group-open:rotate-45" />
                  </summary>
                  <div className="px-6 pb-6 sm:px-9">
                    <p className="text-body3 text-fg/90">{t.intro}</p>
                    <ol className="mt-4 flex flex-col gap-3">
                      {t.steps.map((step, i) => (
                        <li key={step} className="flex gap-3 text-body3 text-fg/90">
                          <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-500 text-xs font-bold text-neutral-50">
                            {i + 1}
                          </span>
                          <span className="pt-0.5">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </details>
              </li>
            ))}
          </ul>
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
