import { Trophy } from "lucide-react";
import { Tag } from "@/components/ui/Tag";
import { AchievementProgressList } from "./AchievementProgressList";

/**
 * Conquistas (grupo e perfil): só a estrutura (prioridades › Decisões da Parte A; o Feed entrou no lote B da Fase 3).
 * As seções seguem mapa-de-telas › Grupo; as regras de conquistas estão adiadas.
 */
const CONTENT = {
  conquistas: {
    icon: Trophy,
    title: "Conquistas",
    intro: "Marcos do grupo e de cada membro.",
    sections: ["Conquistas coletivas", "Conquistas individuais no grupo", "Progresso e desbloqueios"],
  },
  "conquistas-perfil": {
    icon: Trophy,
    title: "Conquistas",
    intro: "Seus marcos, em todos os grupos.",
    sections: ["Últimas conquistas", "Conquistas por grupo", "Progresso e desbloqueios"],
  },
} as const;

export function ComingSoonTab({ kind }: { kind: keyof typeof CONTENT }) {
  const c = CONTENT[kind];
  const Icon = c.icon;
  return (
    <section aria-labelledby={`${kind}-titulo`}>
      <div className="flex flex-wrap items-center gap-3">
        <Icon aria-hidden size={28} className="text-primary-200" />
        <h2 id={`${kind}-titulo`} className="text-h3">
          {c.title}
        </h2>
        <Tag tone="neutral">Em breve</Tag>
      </div>
      <p className="mt-2 text-body3 text-fg/90">{c.intro} Esta aba chega numa próxima fase.</p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {c.sections.filter((s) => !(kind === "conquistas" && s === "Progresso e desbloqueios")).map((s) => (
          <li key={s} className="rounded-card border border-dashed border-primary-700 p-6">
            <p className="text-body1 font-extrabold text-fg/80">{s}</p>
            <div aria-hidden className="mt-4 space-y-2">
              <span className="block h-3 w-3/4 rounded-full bg-white/5" />
              <span className="block h-3 w-1/2 rounded-full bg-white/5" />
            </div>
          </li>
        ))}
      </ul>
      {/* Teste do redesign: no grupo, Progresso e desbloqueios já aparece com o visual (dados de exemplo). */}
      {kind === "conquistas" ? (
        <div className="mt-10">
          <AchievementProgressList />
        </div>
      ) : null}
    </section>
  );
}
