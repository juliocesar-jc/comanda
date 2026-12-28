"use client";
import { type ReactNode, useId } from "react";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/cn";

export function IconButton({ label, className, children, ...props }: { label: string; children: ReactNode } & Omit<React.ComponentProps<"button">, "aria-label">) {
  return (
    <Tooltip text={label}>
      <button type="button" aria-label={label} {...props} className={cn("grid size-11 shrink-0 place-items-center rounded-control text-ink transition hover:bg-wash disabled:pointer-events-none disabled:opacity-30", className)}>
        {children}
      </button>
    </Tooltip>
  );
}

/** Compact on/off control for rows. The label is read by screen readers. */
export function Toggle({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className={cn("grid h-11 w-14 shrink-0 place-items-center", disabled && "opacity-50")}>
      <input type="checkbox" role="switch" aria-label={label} className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden className="relative h-7 w-12 rounded-full bg-ink/25 transition after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-good peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent" />
    </label>
  );
}

export function Segmented<T extends string>({ label, value, options, onChange, className }: { label: string; value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; className?: string }) {
  const name = useId();
  return (
    <fieldset className={cn("flex min-w-0 gap-1 rounded-control bg-wash p-1", className)}>
      <legend className="sr-only">{label}</legend>
      {options.map((o) => (
        <label key={o.value} className="flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[calc(var(--radius-control)-3px)] px-2 text-center text-sm leading-tight font-semibold text-muted has-checked:bg-surface has-checked:text-ink has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-accent">
          <input type="radio" name={name} className="sr-only" checked={value === o.value} onChange={() => onChange(o.value)} />
          {o.label}
        </label>
      ))}
    </fieldset>
  );
}

export function MoneyField({ label, value, onChange, error, hint, optional, className, hideLabel }: { label: string; value: string; onChange: (v: string) => void; error?: string; hint?: string; optional?: boolean; className?: string; hideLabel?: boolean }) {
  const id = useId();
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <label htmlFor={id} className={cn("text-sm font-semibold", hideLabel && "sr-only")}>{label}</label>
      <span className="relative">
        <span aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted">R$</span>
        <input id={id} inputMode="decimal" autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} placeholder={optional ? "opcional" : "0,00"} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-note` : undefined} className={cn(inputClass, "tabular pl-10")} />
      </span>
      {(error || hint) && <p id={`${id}-note`} role={error ? "alert" : undefined} className={cn("text-sm", error ? "font-medium text-bad" : "text-muted")}>{error || hint}</p>}
    </div>
  );
}

export function Confirm({ open, title, body, action, onConfirm, onClose }: { open: boolean; title: string; body: ReactNode; action: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Voltar</Button>
          <Button variant="outline" className="border-bad! text-bad" onClick={() => { onClose(); onConfirm(); }}>{action}</Button>
        </div>
      }
    >
      <div className="text-muted">{body}</div>
    </Sheet>
  );
}

/** Floats above the phone navigation while there are changes to save. */
export function SaveBar({ dirty, saving, onSave, onReset }: { dirty: boolean; saving: boolean; onSave: () => void; onReset: () => void }) {
  if (!dirty) return null;
  return (
    <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 mt-6 flex animate-[rise_.25s] items-center justify-between gap-3 rounded-card bg-ink p-3 pl-4 text-paper shadow-xl md:bottom-4">
      <p className="text-sm font-semibold">Alterações não salvas</p>
      <div className="flex gap-1">
        <Button variant="ghost" size="md" className="text-paper hover:bg-paper/10" onClick={onReset} disabled={saving}>Desfazer</Button>
        <Button onClick={onSave} loading={saving} className="bg-copy-yellow! text-[#171a3b]!">Salvar</Button>
      </div>
    </div>
  );
}
