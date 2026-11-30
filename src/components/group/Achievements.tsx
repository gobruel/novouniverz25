import { Trophy } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Conquistas ficam para depois do lançamento (regras › Conquistas, adiado em 29/11/2026):
 * o cartão das colunas dos perfis mostra só "Em breve".
 */
export function LatestAchievements({ className }: { className?: string }) {
  return (
    <section aria-labelledby="ultimas-conquistas" className={cn("text-center", className)}>
      <h2 id="ultimas-conquistas" className="text-body3 font-bold">
        Últimas conquistas
      </h2>
      <div className="mt-3 flex flex-col items-center gap-1 rounded-card border border-white/10 p-4">
        <Trophy aria-hidden size={24} className="text-primary-200" />
        <p className="text-label2 font-bold">Em breve</p>
      </div>
    </section>
  );
}
