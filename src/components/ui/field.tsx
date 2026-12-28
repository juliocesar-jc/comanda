"use client";
import { type ComponentProps, type ReactNode, useId } from "react";
import { cn } from "@/lib/cn";

export const inputClass =
  "w-full rounded-control border border-line bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-muted/80 transition focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/20 aria-invalid:border-bad disabled:opacity-60";

type Shell = { label: string; hint?: ReactNode; error?: string; className?: string };

function Wrap({ id, label, hint, error, className, children }: Shell & { id: string; children: ReactNode }) {
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      {children}
      {error ? (
        <p id={`${id}-note`} role="alert" className="text-sm font-medium text-bad">{error}</p>
      ) : hint ? (
        <p id={`${id}-note`} className="text-sm text-muted">{hint}</p>
      ) : null}
    </div>
  );
}
const aria = (id: string, p: Shell) => ({
  id,
  "aria-invalid": p.error ? (true as const) : undefined,
  "aria-describedby": p.error || p.hint ? `${id}-note` : undefined,
});

export function Field({ label, hint, error, className, ...props }: Shell & Omit<ComponentProps<"input">, "className">) {
  const id = useId();
  return (
    <Wrap {...{ id, label, hint, error, className }}>
      <input {...props} {...aria(id, { label, hint, error })} className={inputClass} />
    </Wrap>
  );
}
export function TextArea({ label, hint, error, className, ...props }: Shell & Omit<ComponentProps<"textarea">, "className">) {
  const id = useId();
  return (
    <Wrap {...{ id, label, hint, error, className }}>
      <textarea rows={3} {...props} {...aria(id, { label, hint, error })} className={cn(inputClass, "resize-y")} />
    </Wrap>
  );
}
export function Select({ label, hint, error, className, ...props }: Shell & Omit<ComponentProps<"select">, "className">) {
  const id = useId();
  return (
    <Wrap {...{ id, label, hint, error, className }}>
      <select {...props} {...aria(id, { label, hint, error })} className={cn(inputClass, "h-[46px]")} />
    </Wrap>
  );
}

export function Switch({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className={cn("flex items-center justify-between gap-4", disabled && "opacity-60")}>
      <span className="grid">
        <span className="font-semibold">{label}</span>
        {hint && <span className="text-sm text-muted">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden className="relative h-7 w-12 shrink-0 rounded-full bg-ink/25 transition after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-good peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent" />
    </label>
  );
}
