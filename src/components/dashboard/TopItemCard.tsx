import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CoverImage } from "@/components/ui/CoverImage";
import { CATEGORY_LABEL } from "@/data/categories";
import type { Category, MusicItem } from "@/domain/types";
import { cn } from "@/lib/cn";

const label = (c: Category) => `Top 1 ${CATEGORY_LABEL[c]}`;

/** Card "Top 1" do resumo (dashboard.jpeg). A seta abre a categoria no chart do grupo. */
export function TopItemCard({
  category,
  item,
  href,
  linkLabel = "no chart",
}: {
  category: Category;
  item: MusicItem | null;
  href: string;
  /** Final do rótulo da seta ("Abrir Top 1 Artista no chart"). */
  linkLabel?: string;
}) {
  return (
    <article className="relative flex min-w-0 items-center gap-4 sm:block">
      <span className="absolute -top-3 -left-3 z-10 rounded-t-lg rounded-br-lg bg-primary-500 px-3 py-1.5 text-label2 font-bold">
        {label(category)}
      </span>
      {item ? (
        <CoverImage src={item.imageUrl} alt={item.name} category={category} className="w-28 rounded-md sm:w-full" />
      ) : (
        <CoverImage alt="Sem item nesta semana" category={category} className="w-28 rounded-md opacity-50 sm:w-full" />
      )}
      <div className="flex min-w-0 flex-1 items-start justify-between gap-3 sm:mt-3">
        <div className="min-w-0">
          {/* Sem item, o "Poxa, nenhum dado" quebra a linha em vez de cortar. */}
          <h3 className={cn("text-body1 leading-tight font-black lg:text-[1.375rem]", item && "truncate")} title={item?.name}>
            {item?.name ?? "Poxa, nenhum dado"}
          </h3>
          {item?.artistName ? <p title={item.artistName} className="truncate text-body3 text-fg/90">{item.artistName}</p> : null}
        </div>
        <Link
          href={href}
          aria-label={`Abrir ${label(category)} ${linkLabel}`}
          className="mt-1 inline-flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-secondary-500 text-secondary-500 hover:bg-secondary-500/15"
        >
          <ChevronRight aria-hidden size={20} />
        </Link>
      </div>
    </article>
  );
}
