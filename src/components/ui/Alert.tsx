import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";

export type AlertTone = "success" | "error" | "warning" | "info" | "neutral";

const tones: Record<AlertTone, { box: string; icon: ReactNode }> = {
  success: {
    box: "border-success-500 bg-success-50 text-secondary-700",
    icon: <CheckCircle2 size={16} className="fill-success-500 text-success-50" />,
  },
  error: {
    box: "border-error-700 bg-error-50 text-error-700",
    icon: <XCircle size={16} className="fill-error-700 text-error-50" />,
  },
  warning: {
    box: "border-warning-700 bg-warning-50 text-warning-700",
    icon: <AlertTriangle size={16} className="fill-warning-700 text-warning-50" />,
  },
  info: {
    box: "border-info-700 bg-info-50 text-info-700",
    icon: <Info size={16} className="fill-info-700 text-info-50" />,
  },
  neutral: { box: "border-neutral-500 bg-neutral-50 text-neutral-700", icon: null },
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
      className={cn("animate-enter flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-body3 font-semibold", t.box, className)}
    >
      {t.icon ? <span className="shrink-0">{t.icon}</span> : null}
      <div className="min-w-0 flex-1">{children}</div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
