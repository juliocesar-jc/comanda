import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const variants = {
  solid: "bg-accent text-accent-ink hover:brightness-110",
  ink: "bg-ink text-paper hover:opacity-90",
  outline: "border border-line bg-surface hover:border-ink/40",
  ghost: "hover:bg-wash",
  danger: "text-bad hover:bg-bad/10",
};
const sizes = { sm: "h-9 px-3 text-sm", md: "h-11 px-4 text-[15px]", lg: "h-13 px-6 text-base", icon: "size-11" };

type Look = { variant?: keyof typeof variants; size?: keyof typeof sizes };

export const buttonClass = ({ variant = "solid", size = "md" }: Look = {}, extra?: string) =>
  cn(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap",
    "transition duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
    variants[variant],
    sizes[size],
    extra,
  );

export function Button({ variant, size, className, loading, children, disabled, ...props }: ComponentProps<"button"> & Look & { loading?: boolean }) {
  return (
    <button type="button" {...props} disabled={disabled || loading} aria-busy={loading || undefined} className={buttonClass({ variant, size }, className)}>
      {loading && <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, size, className, ...props }: ComponentProps<typeof Link> & Look) {
  return <Link {...props} className={buttonClass({ variant, size }, className as string)} />;
}
