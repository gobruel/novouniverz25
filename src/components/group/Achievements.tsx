"use client";

import { AlertTriangle, Trophy } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";
import {
  ACHIEVEMENTS,
  achievementInfo,
  isMilestone,
  readGroupAchievements,
  readLatestAchievements,
  useAchievementRankings,
  useFeedTotals,
  type LatestAchievement,
} from "@/data/achievements";
import { listGroupsForUser } from "@/data/repository";
import type { AchievementProgress } from "@/domain/achievements";
import type { Group } from "@/domain/types";
import { cn } from "@/lib/cn";
import { formatNumber, formatNumericDay } from "@/lib/format";

/*
 * Conquistas (regras › Conquistas › Proposta de sistema, 08/12/2026), com o visual das
 * certificações do redesign: o vinil com a cor do nível no centro, o quadro com a
 * plaquinha e a barra de progresso.
 */

/** Cor do nível: 0 bloqueada, 1 Bronze (ou marco), 2 Prata, 3 Ouro. */
export const TIER_COLOR = ["#3b2a52", "#cd7f32", "#c9cdd6", "#fab205"] as const;
const TIER_NAME = ["Bloqueada", "Bronze", "Prata", "Ouro"] as const;

const tierName = (id: Parameters<typeof isMilestone>[0], tier: number) => (tier > 0 && isMilestone(id) ? "Marco" : TIER_NAME[tier]);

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
        style={{ background: `radial-gradient(circle, #07000f 0 8%, transparent 9%), ${locked ? TIER_COLOR[0] : color}` }}
      />
    </span>
  );
}

function Loading() {
  return (
    <div className="flex justify-center py-16">
      <Spinner size={28} label="Calculando as conquistas" />
    </div>
  );
}

function LoadError() {
  return (
    <EmptyState
      icon={<AlertTriangle size={36} />}
      title="Não deu para calcular as conquistas"
      description="Algumas semanas não carregaram."
      action={<Button onClick={() => window.location.reload()}>Tentar de novo</Button>}
    />
  );
}

/** Quadro de certificação: disco com moldura na cor do nível, plaquinha e progresso. */
function Plaque({ p, holders, memberCount, weekLabel }: { p: AchievementProgress; holders: number; memberCount: number; weekLabel: (id: string) => string }) {
  const info = achievementInfo(p.id);
  const color = TIER_COLOR[p.tier];
  const last = p.earned[p.earned.length - 1];
  const pct = p.nextGoal ? Math.min(100, Math.round((p.value / p.nextGoal) * 100)) : 100;
  return (
    <li className={cn("flex flex-col items-center rounded-card bg-gradient-to-b from-surface-strong to-[#14002b] p-4 text-center", p.tier === 0 && "opacity-60")}>
      <div className="w-full max-w-[11rem] rounded-md border-[3px] bg-gradient-to-br from-[#1a1a1a] to-[#050505] p-3" style={{ borderColor: color }}>
        <Vinyl color={color} locked={p.tier === 0} className="mx-auto w-[85%]" />
        <div className="mt-3 rounded-sm bg-white/10 px-2 py-1.5 text-xs font-bold" style={{ borderTop: `2px solid ${color}`, color: p.tier === 3 ? TIER_COLOR[3] : undefined }}>
          {info.title}
          <span className="block font-mono font-normal text-fg-muted">{tierName(p.id, p.tier)}</span>
        </div>
      </div>
      <p className="mt-3 text-label2 text-fg/90">{info.description}</p>
      {last?.weekId && <p className="mt-1 font-mono text-xs text-fg-muted">Adquirida em {weekLabel(last.weekId)}</p>}
      {p.nextGoal ? (
        <div className="mt-3 w-full">
          <div
            role="progressbar"
            aria-label={`Progresso: ${info.title}`}
            aria-valuemin={0}
            aria-valuemax={p.nextGoal}
            aria-valuenow={p.value}
            className="h-2 overflow-hidden rounded-full bg-white/15"
          >
            <span className="block h-full rounded-full bg-secondary-500" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 text-right font-mono text-xs text-fg-muted">
            {formatNumber(Math.min(p.value, p.nextGoal))} de {formatNumber(p.nextGoal)}
          </p>
        </div>
      ) : null}
      <p className="mt-2 font-mono text-xs text-fg-muted">
        {holders} de {memberCount} {memberCount === 1 ? "membro tem" : "membros têm"}
      </p>
    </li>
  );
}

/** Aba Conquistas do grupo: ranking e a parede de quem está vendo. */
export function GroupAchievementsTab({ group, userId }: { group: Group; userId: string }) {
  const ranks = useAchievementRankings([group]);
  const feed = useFeedTotals([group]);
  const state = ranks === "error" || feed === "error" ? "error" : ranks === "ready" && feed === "ready" ? "ready" : "loading";
  if (state === "loading") return <Loading />;
  if (state === "error") return <LoadError />;
  const view = readGroupAchievements(group);
  if (!view) return <EmptyState icon={<Trophy size={36} />} title="Ainda sem conquistas" description="As conquistas aparecem depois da primeira semana fechada." />;
  const me = view.members.find((m) => m.userId === userId) ?? view.members[0];
  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="ranking-conquistas">
        <h3 id="ranking-conquistas" className="text-body1 font-extrabold">
          Ranking do grupo
        </h3>
        <ol className="mt-4 flex flex-col gap-2">
          {view.members.map((m) => (
            <li key={m.userId} className={cn("flex items-center gap-3 rounded-2xl bg-surface px-4 py-3", m.userId === userId && "ring-1 ring-secondary-500")}>
              <span className="w-6 font-mono text-label2 text-fg-muted">{m.rank}</span>
              <Avatar person={m.user} size="sm" />
              <span className="min-w-0 flex-1 truncate text-body3 font-bold">{m.user.displayName}</span>
              <span className="font-mono text-label2">
                {formatNumber(m.points)} {m.points === 1 ? "ponto" : "pontos"}
              </span>
            </li>
          ))}
        </ol>
      </section>
      {me && (
        <section aria-labelledby="parede-conquistas">
          <h3 id="parede-conquistas" className="text-body1 font-extrabold">
            {me.userId === userId ? "Suas conquistas" : `Conquistas de ${me.user.displayName}`}
          </h3>
          <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {ACHIEVEMENTS.map((a) => {
              const p = me.list.find((x) => x.id === a.id)!;
              return <Plaque key={a.id} p={p} holders={view.holders[a.id]} memberCount={view.memberCount} weekLabel={view.weekLabel} />;
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function useLatest(userId: string): { state: "loading" | "ready" | "error"; list: LatestAchievement[] } {
  const groups = listGroupsForUser(userId);
  const ranks = useAchievementRankings(groups);
  const feed = useFeedTotals(groups);
  const state = ranks === "error" || feed === "error" ? "error" : ranks === "ready" && feed === "ready" ? "ready" : "loading";
  return { state, list: state === "ready" ? readLatestAchievements(userId) : [] };
}

const latestLabel = (a: LatestAchievement) => `${achievementInfo(a.id).title} (${tierName(a.id, a.tier)}). Grupo: ${a.group.name}`;

/** "Últimas conquistas" nas colunas dos perfis: minis 4 por linha. */
export function LatestAchievements({ userId, className }: { userId: string; className?: string }) {
  const { state, list } = useLatest(userId);
  return (
    <section aria-labelledby="ultimas-conquistas" className={cn("text-center", className)}>
      <h2 id="ultimas-conquistas" className="text-body3 font-bold">
        Últimas conquistas
      </h2>
      {state === "loading" ? (
        <Spinner className="mx-auto mt-3" label="Carregando" />
      ) : list.length === 0 ? (
        <p className="mt-3 text-label2 text-fg-muted">{state === "error" ? "Não carregou." : "Nenhuma ainda."}</p>
      ) : (
        <ul className="mt-3 grid grid-cols-4 justify-items-center gap-2.5">
          {list.map((a) => (
            <li key={`${a.group.id}-${a.id}-${a.tier}`} title={latestLabel(a)}>
              <Vinyl color={TIER_COLOR[a.tier]} className="size-11" />
              <span className="sr-only">{latestLabel(a)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Aba Conquistas do perfil (decidido em 08/12/2026: só as últimas ganhas). */
export function ProfileAchievementsTab({ userId }: { userId: string }) {
  const { state, list } = useLatest(userId);
  if (state === "loading") return <Loading />;
  if (state === "error") return <LoadError />;
  if (list.length === 0) return <EmptyState icon={<Trophy size={36} />} title="Nenhuma conquista ainda" description="As conquistas são ganhas dentro dos grupos." />;
  return (
    <section aria-labelledby="perfil-conquistas">
      <h3 id="perfil-conquistas" className="text-body1 font-extrabold">
        Últimas conquistas
      </h3>
      <ul className="mt-4 flex flex-col gap-3">
        {list.map((a) => {
          const info = achievementInfo(a.id);
          return (
            <li key={`${a.group.id}-${a.id}-${a.tier}`} title={`Grupo: ${a.group.name}`} className="grid grid-cols-[2.75rem_1fr] items-center gap-4 rounded-2xl bg-surface px-4 py-3.5 sm:grid-cols-[2.75rem_1fr_auto]">
              <Vinyl color={TIER_COLOR[a.tier]} className="size-11" />
              <div className="min-w-0">
                <p className="text-body3 font-extrabold" style={{ color: a.tier === 3 && !isMilestone(a.id) ? TIER_COLOR[3] : undefined }}>
                  {info.title} <span className="font-mono text-xs font-normal text-fg-muted">{tierName(a.id, a.tier)}</span>
                </p>
                <p className="text-label2 text-fg/90">{info.description}</p>
                <p className="sr-only">Grupo: {a.group.name}</p>
              </div>
              <p className="col-span-2 font-mono text-xs text-fg-muted sm:col-span-1">Adquirida em {formatNumericDay(a.date)}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
