import { Trophy } from "lucide-react";
import { Tag } from "@/components/ui/Tag";
import { AchievementProgressList } from "./AchievementProgressList";
import { AchievementWall } from "./Achievements";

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
        <Tag tone="neutral">Prévia</Tag>
      </div>
      <p className="mt-2 text-body3 text-fg/90">{c.intro} Por enquanto, só o visual, com dados de exemplo.</p>
      {/* Teste do redesign: certificações (quadros com vinil) e Progresso e desbloqueios. */}
      <div className="mt-8">
        <AchievementWall />
      </div>
      <div className="mt-10">
        <AchievementProgressList />
      </div>
    </section>
  );
}
