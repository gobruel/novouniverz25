import { Tag } from "@/components/ui/Tag";

/**
 * Coluna ao lado do ranking (grupo.jpeg / perfil de usuário.jpeg), reservada para
 * os blocos que entram depois da Fase 1 (prioridades › Decisões da Parte A:
 * "aparecem só como espaço reservado, sem dados"). Só no desktop: no celular o
 * ranking ocupa a largura toda.
 */
export function ChartSidebar({ slots }: { slots: { title: string; size?: "sm" | "md" | "lg" }[] }) {
  return (
    <aside aria-label="Estatísticas em breve" className="hidden flex-col gap-4 lg:flex">
      {slots.map((s) => (
        <section
          key={s.title}
          className={
            "rounded-card border border-dashed border-primary-700/70 p-5 " +
            (s.size === "lg" ? "min-h-56" : s.size === "sm" ? "min-h-24" : "min-h-40")
          }
        >
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-body3 font-bold text-fg/80">{s.title}</h3>
            <Tag tone="neutral" className="shrink-0 px-2 py-0.5 text-[10px]">
              Em breve
            </Tag>
          </div>
          <div aria-hidden className="mt-4 space-y-2">
            <span className="block h-2.5 w-3/4 rounded-full bg-white/5" />
            <span className="block h-2.5 w-1/2 rounded-full bg-white/5" />
          </div>
        </section>
      ))}
    </aside>
  );
}
