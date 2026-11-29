import { Tag } from "@/components/ui/Tag";
import { ACHIEVEMENTS_PREVIEW, TIER_COLOR, type AchievementPreview } from "@/data/achievements-preview";
import { cn } from "@/lib/cn";

/*
 * Conquistas como certificações (teste do redesign, 29/11/2026): um vinil com a cor
 * do nível no centro. Quadro com plaquinha na aba; mini vinil nas colunas dos perfis.
 * Tudo com dados de exemplo ([DECIDIR] lista, níveis e regras).
 */

/** O disco: sulcos, brilho e o rótulo do centro na cor do nível (com o furo). */
export function Vinyl({ color, locked, className }: { color: string; locked?: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("relative block aspect-square rounded-full shadow-[0_10px_22px_-10px_#000]", locked && "opacity-40", className)}
      style={{ background: "repeating-radial-gradient(circle, #191919 0 1.2px, #0a0a0a 1.2px 2.6px)" }}
    >
      <span
        className="absolute inset-0 rounded-full"
        style={{ background: "conic-gradient(from 30deg, #fff0 0 20%, #ffffff2e 25%, #fff0 32% 70%, #ffffff24 75%, #fff0 82%)" }}
      />
      <span
        className="absolute inset-[31%] rounded-full shadow-[0_0_0_1.5px_#000]"
        style={{ background: `radial-gradient(circle, #07000f 0 8%, transparent 9%), ${locked ? "#3b2a52" : color}` }}
      />
    </span>
  );
}

/** "Últimas conquistas": minis 4 por linha (miniatura C). */
export function LatestAchievements({ className }: { className?: string }) {
  const list = ACHIEVEMENTS_PREVIEW;
  return (
    <section aria-labelledby="ultimas-conquistas" className={cn("text-center", className)}>
      <h2 id="ultimas-conquistas" className="text-body3 font-bold">
        Últimas conquistas
      </h2>
      <ul className="mt-3 grid grid-cols-4 justify-items-center gap-2.5">
        {list.map((a) => (
          <li key={a.id} title={a.holder ? `${a.title}: ${a.holder}` : `${a.title} (ainda não)`}>
            <Vinyl color={TIER_COLOR[a.tier]} locked={!a.holder} className="size-11" />
            <span className="sr-only">{a.holder ? `${a.title}, ${a.holder}` : `${a.title}, ainda não`}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-fg-muted">Prévia com dados de exemplo</p>
    </section>
  );
}

/** Quadro de certificação: disco com moldura na cor do nível e a plaquinha. */
function Plaque({ a }: { a: AchievementPreview }) {
  const color = TIER_COLOR[a.tier];
  return (
    <li className={cn("flex flex-col items-center rounded-card bg-gradient-to-b from-surface-strong to-[#14002b] p-4 text-center", !a.holder && "opacity-60")}>
      <div className="w-full max-w-[11rem] rounded-md border-[3px] bg-gradient-to-br from-[#1a1a1a] to-[#050505] p-3" style={{ borderColor: a.holder ? color : "#3b2a52" }}>
        <Vinyl color={color} locked={!a.holder} className="mx-auto w-[85%]" />
        <div className="mt-3 rounded-sm bg-white/10 px-2 py-1.5 text-xs font-bold" style={{ borderTop: `2px solid ${a.holder ? color : "#3b2a52"}` }}>
          {a.title}
          <span className="block font-mono font-normal text-fg-muted">{a.holder ?? "ainda ninguém"}</span>
        </div>
      </div>
      <p className="mt-3 text-label2 text-fg/90">{a.description}</p>
    </li>
  );
}

/** Parede de conquistas (aba Conquistas do grupo e do perfil). */
export function AchievementWall() {
  return (
    <section aria-labelledby="parede-conquistas">
      <div className="flex flex-wrap items-center gap-3">
        <h3 id="parede-conquistas" className="text-body1 font-extrabold">
          Certificações
        </h3>
        <Tag tone="neutral">Prévia com dados de exemplo</Tag>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {ACHIEVEMENTS_PREVIEW.map((a) => (
          <Plaque key={a.id} a={a} />
        ))}
      </ul>
    </section>
  );
}
