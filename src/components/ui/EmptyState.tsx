import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Estado vazio / sem dados. O texto final do "Poxa, nenhum dado" será definido no design. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-card border border-dashed border-primary-700 px-6 py-12 text-center",
        className,
      )}
    >
      {icon ? <span className="text-primary-200">{icon}</span> : null}
      <p className="text-h4">{title}</p>
      {description ? <div className="max-w-md text-body3 text-fg-muted">{description}</div> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
