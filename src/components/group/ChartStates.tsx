import { CloudOff, Music2, RotateCcw, SearchX } from "lucide-react";
import { NoChartYet } from "@/components/dashboard/WeekSummary";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Spinner";
import type { Category, Group, Week } from "@/domain/types";
import { emptyNewerWeeksText } from "@/data/lastfm-messages";
import { formatWeekRange } from "@/lib/format";

/** Carregamento do ranking. */
export function ChartListSkeleton() {
  return (
    <div>
      <span className="sr-only">Carregando o chart…</span>
      <ul aria-hidden className="flex flex-col gap-6">
        {[0, 1, 2, 3, 4].map((i) => (
          <li key={i} className="flex items-center gap-4">
            <Skeleton className="size-8 rounded-full" />
            <Skeleton className="h-10 w-8" />
            <Skeleton className="size-16 rounded-xl sm:size-24" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-4 w-24" />
            </div>
            <Skeleton className="hidden h-10 w-64 md:block" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Falha ao ler o chart, com nova tentativa. */
export function ChartError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Alert
      tone="error"
      action={
        // Botão próprio: o "ghost" usa texto branco, ilegível no fundo claro do aviso.
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-error-700 px-4 text-[0.8125rem] font-medium text-error-700 hover:bg-error-700/10"
        >
          <RotateCcw aria-hidden size={14} /> Tentar novamente
        </button>
      }
    >
      {message}
      <span className="block text-label2 font-medium">Não conseguimos carregar o chart desta semana.</span>
    </Alert>
  );
}

/** "Poxa, nenhum dado": o grupo ainda não tem semana fechada. */
export function ChartNoHistory({ group }: { group: Group }) {
  return <NoChartYet group={group} className="mt-0" />;
}

/** A semana fechou, mas o chart dela ainda não está disponível. */
export function ChartUnavailable() {
  return (
    <EmptyState
      icon={<CloudOff size={36} />}
      title="Dados indisponíveis"
      description="O chart desta semana ainda não está disponível: o histórico dos membros está sendo processado. Volte mais tarde ou escolha outra semana."
    />
  );
}

const withArticle: Record<Category, string> = { artist: "um artista", track: "uma música", album: "um álbum" };

/** Chart fechado, mas sem nenhum item nesta categoria. */
export function EmptyCategory({ category }: { category: Category }) {
  return (
    <EmptyState
      icon={<Music2 size={36} />}
      title="Poxa, nenhum dado"
      description={`Nenhum membro teve ${withArticle[category]} no top 25 nesta semana.`}
    />
  );
}

/** Busca ou filtros sem resultado. */
export function ChartNoResults({ onClear }: { onClear: () => void }) {
  return (
    <EmptyState
      icon={<SearchX size={36} />}
      title="Nada por aqui"
      description="Nenhum item do chart combina com a busca e os filtros escolhidos."
      action={
        <Button variant="outline" size="sm" onClick={onClear}>
          Limpar filtros
        </Button>
      }
    />
  );
}

/** Aviso quando há semanas mais novas sem dados e a tela mostra a última atualizada (12/12/2026). */
export function EmptyNewerWeeksNotice({ weeks, shownIndex, className }: { weeks: Week[]; shownIndex: number; className?: string }) {
  if (shownIndex < 0 || shownIndex >= weeks.length - 1) return null;
  const newest = weeks[weeks.length - 1];
  const range = formatWeekRange(newest.start, newest.end);
  return (
    <Alert tone="info" className={className}>
      {emptyNewerWeeksText(shownIndex + 2, weeks.length, range, shownIndex + 1)}
    </Alert>
  );
}
