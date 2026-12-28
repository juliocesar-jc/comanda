import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Label, dotted leader, value: the way a paper comanda lines up prices. */
export function Leader({ label, value, className }: { label: ReactNode; value: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-baseline gap-2", className)}>
      <span className="min-w-0 break-words">{label}</span>
      <span aria-hidden className="min-w-4 flex-1 -translate-y-[3px] border-b-2 border-dotted border-ink/20" />
      <span className="shrink-0 font-ticket tabular">{value}</span>
    </div>
  );
}
