import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Card } from "./Card";

/** Bloco das telas de Configuração (grupo e perfil): título, descrição e conteúdo. */
export function SettingsSection({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("p-6 sm:p-8", className)}>
      <h2 className="text-h4">{title}</h2>
      {description ? <p className="mt-1 text-label2 text-fg-muted">{description}</p> : null}
      <div className="mt-5">{children}</div>
    </Card>
  );
}

/** Rótulo + valor, com uma ação opcional à direita (ex.: "Editar"). */
export function SettingsField({ label, value, action }: { label: string; value: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 py-2">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-wide text-fg-muted uppercase">{label}</p>
        <div className="mt-0.5 text-body3 break-words">{value}</div>
      </div>
      {action}
    </div>
  );
}
