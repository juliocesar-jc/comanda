import { brand } from "@/config/brand";
import { cn } from "@/lib/cn";

export function Logo({ className, markOnly }: { className?: string; markOnly?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-display text-[22px] font-extrabold tracking-tight", className)}>
      <svg viewBox="0 0 24 28" aria-hidden className="h-[1.25em] w-auto">
        <path d="M2 2l2.5 2L7 2l2.5 2L12 2l2.5 2L17 2l2.5 2L22 2v24l-2.5-2L17 26l-2.5-2L12 26l-2.5-2L7 26l-2.5-2L2 26z" fill="var(--accent)" />
        <path d="M16.2 10.6a5.2 5.2 0 1 0 0 6.8" fill="none" stroke="var(--accent-ink)" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
      {markOnly ? <span className="sr-only">{brand.name}</span> : brand.name}
    </span>
  );
}
