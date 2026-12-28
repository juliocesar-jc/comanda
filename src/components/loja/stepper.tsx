"use client";
import { Minus, Plus, Trash2 } from "lucide-react";

export function Stepper({ value, onChange, name, min = 1, compact }: { value: number; onChange: (v: number) => void; name: string; min?: number; compact?: boolean }) {
  const button = "grid size-11 place-items-center rounded-control transition hover:bg-wash active:scale-95 disabled:opacity-30 disabled:pointer-events-none";
  return (
    <div role="group" aria-label={`Quantidade de ${name}`} className="inline-flex items-center rounded-control border border-line bg-surface">
      <button type="button" className={button} disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={compact && value === 1 ? `Remover ${name}` : `Menos um ${name}`}>
        {compact && value === 1 ? <Trash2 className="size-4" /> : <Minus className="size-4" />}
      </button>
      <output aria-live="polite" className="min-w-7 text-center font-ticket text-base tabular">{value}</output>
      <button type="button" className={button} disabled={value >= 50} onClick={() => onChange(value + 1)} aria-label={`Mais um ${name}`}>
        <Plus className="size-4" />
      </button>
    </div>
  );
}
