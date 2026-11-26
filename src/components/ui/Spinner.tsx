import { cn } from "@/lib/cn";

export function Spinner({ size = 20, className, label }: { size?: number; className?: string; label?: string }) {
  return (
    <span role={label ? "status" : undefined} className={cn("inline-flex items-center gap-2", className)}>
      <span
        aria-hidden
        className="inline-block animate-spin rounded-full border-2 border-current border-r-transparent"
        style={{ width: size, height: size }}
      />
      {label ? <span className="text-body3">{label}</span> : null}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block animate-pulse rounded-lg bg-white/10", className)} />;
}
