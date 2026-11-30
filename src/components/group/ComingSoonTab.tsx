import { Trophy } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";

/**
 * Conquistas (grupo e perfil): ficam para depois do lançamento (regras › Conquistas,
 * adiado em 29/11/2026). A aba mostra só "Em breve".
 */
const CONTENT = {
  conquistas: { title: "Conquistas", intro: "Marcos do grupo e de cada membro." },
  "conquistas-perfil": { title: "Conquistas", intro: "Seus marcos, em todos os grupos." },
} as const;

export function ComingSoonTab({ kind }: { kind: keyof typeof CONTENT }) {
  const c = CONTENT[kind];
  return (
    <section aria-labelledby={`${kind}-titulo`}>
      <div className="flex flex-wrap items-center gap-3">
        <Trophy aria-hidden size={28} className="text-primary-200" />
        <h2 id={`${kind}-titulo`} className="text-h3">
          {c.title}
        </h2>
      </div>
      <p className="mt-2 text-body3 text-fg/90">{c.intro}</p>
      <EmptyState className="mt-10" icon={<Trophy size={36} />} title="Em breve" description="As conquistas chegam depois do lançamento." />
    </section>
  );
}
