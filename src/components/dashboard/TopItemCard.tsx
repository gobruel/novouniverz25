import { ChevronRight } from "lucide-react";
import { CoverImage } from "@/components/ui/CoverImage";
import type { Category, MusicItem } from "@/domain/types";

const label: Record<Category, string> = { artist: "Top 1 Artista", track: "Top 1 Música", album: "Top 1 Álbum" };

/**
 * Card "Top 1" do resumo (dashboard.jpeg). A seta abre a categoria no chart
 * do grupo, que chega na etapa 4: por ora fica desabilitada.
 */
export function TopItemCard({ category, item }: { category: Category; item: MusicItem | null }) {
  return (
    <article className="relative flex min-w-0 items-center gap-4 sm:block">
      <span className="absolute -top-3 -left-3 z-10 rounded-t-lg rounded-br-lg bg-primary-500 px-3 py-1.5 text-label2 font-bold">
        {label[category]}
      </span>
      {item ? (
        <CoverImage src={item.imageUrl} alt={item.name} category={category} className="w-28 rounded-md sm:w-full" />
      ) : (
        <CoverImage alt="Sem item nesta semana" category={category} className="w-28 rounded-md opacity-50 sm:w-full" />
      )}
      <div className="flex min-w-0 flex-1 items-start justify-between gap-3 sm:mt-3">
        <div className="min-w-0">
          <h3 className="line-clamp-2 font-display text-body1 leading-tight lg:text-[1.375rem] font-extrabold break-words" title={item?.name}>
            {item?.name ?? "Poxa, nenhum dado"}
          </h3>
          {item?.artistName ? <p className="truncate text-body3 text-fg/90">{item.artistName}</p> : null}
        </div>
        <button
          type="button"
          disabled
          title="O chart completo chega na próxima etapa"
          aria-label={`Abrir ${label[category]} no chart (em breve)`}
          className="mt-1 inline-flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-secondary-500 text-secondary-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <ChevronRight aria-hidden size={20} />
        </button>
      </div>
    </article>
  );
}
