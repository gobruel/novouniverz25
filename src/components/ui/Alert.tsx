import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";

export type AlertTone = "success" | "error" | "warning" | "info" | "neutral";

const tones: Record<AlertTone, { box: string; icon: ReactNode }> = {
  // Redesign: avisos escuros (o fundo claro era o elemento mais brilhante da tela); a cor fica no ícone e na borda.
  success: {
    box: "border-success-500/40 bg-success-500/10 text-success-200",
    icon: <CheckCircle2 size={16} className="text-success-500" />,
  },
  error: {
    box: "border-error-500/40 bg-error-500/10 text-error-200",
    icon: <XCircle size={16} className="text-error-500" />,
  },
  warning: {
    box: "border-warning-500/40 bg-warning-500/10 text-warning-200",
    icon: <AlertTriangle size={16} className="text-warning-500" />,
  },
  info: {
    box: "border-info-500/40 bg-info-500/10 text-info-200",
    icon: <Info size={16} className="text-info-500" />,
  },
  neutral: { box: "border-border-strong bg-surface text-fg-muted", icon: null },
};

interface Props {
  tone: AlertTone;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}

/** Aviso em caixa (componentes principais.jpeg / estados de interface.jpeg). */
export function Alert({ tone, children, action, className }: Props) {
  const t = tones[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("animate-enter flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-body3 font-medium", t.box, className)}
    >
      {t.icon ? <span className="shrink-0">{t.icon}</span> : null}
      <div className="min-w-0 flex-1">{children}</div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
