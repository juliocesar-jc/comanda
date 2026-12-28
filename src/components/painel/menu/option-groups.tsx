"use client";
import { ChevronDown, ChevronUp, Minus, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { IconButton, Toggle } from "../ui";
import { type DraftGroup, emptyOption } from "./draft";

const newGroup = (name: string, min: number, max: number): DraftGroup => ({ id: crypto.randomUUID(), name, min, max, options: [emptyOption()] });

function rule(g: DraftGroup) {
  const options = (n: number) => `${n} ${n === 1 ? "opção" : "opções"}`;
  if (g.min === 0) return `Opcional: o cliente pode escolher até ${options(g.max)}.`;
  if (g.min === g.max) return `Obrigatório: o cliente escolhe ${options(g.min)}.`;
  return `Obrigatório: o cliente escolhe de ${g.min} a ${options(g.max)}.`;
}

export function OptionGroups({ groups, onChange, errors }: { groups: DraftGroup[]; onChange: (g: DraftGroup[]) => void; errors: Record<string, string> }) {
  const patch = (i: number, change: Partial<DraftGroup>) => onChange(groups.map((g, j) => (j === i ? { ...g, ...change } : g)));
  const move = (i: number, by: number) => {
    const list = [...groups];
    [list[i], list[i + by]] = [list[i + by], list[i]];
    onChange(list);
  };
  return (
    <div className="grid gap-3">
      {groups.map((g, i) => (
        <fieldset key={g.id} className={cn("grid min-w-0 gap-3 rounded-card border border-line bg-surface p-3", errors[`group.${i}`] && "border-bad")}>
          <legend className="sr-only">Grupo {i + 1}</legend>
          <div className="flex items-end gap-1">
            <Field label="Pergunta para o cliente" value={g.name} maxLength={80} placeholder="Ex.: Ponto da carne" onChange={(e) => patch(i, { name: e.target.value })} className="min-w-0 flex-1" />
            {i > 0 && <IconButton label="Subir grupo" onClick={() => move(i, -1)}><ChevronUp className="size-4" /></IconButton>}
            {i < groups.length - 1 && <IconButton label="Descer grupo" onClick={() => move(i, 1)}><ChevronDown className="size-4" /></IconButton>}
            <IconButton label="Excluir grupo" onClick={() => onChange(groups.filter((_, j) => j !== i))}><Trash2 className="size-4" /></IconButton>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Stepper label="Mínimo" value={g.min} min={0} max={20} onChange={(min) => patch(i, { min, max: Math.max(min, g.max) })} />
            <Stepper label="Máximo" value={g.max} min={1} max={20} onChange={(max) => patch(i, { max, min: Math.min(max, g.min) })} />
          </div>
          <p className="text-sm text-muted">{rule(g)}</p>

          <ul className="grid gap-2">
            {g.options.map((o, k) => {
              const set = (change: Partial<typeof o>) => patch(i, { options: g.options.map((x, j) => (j === k ? { ...x, ...change } : x)) });
              return (
                <li key={o.id} className="grid grid-cols-[minmax(0,1fr)_6.5rem] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_7rem_auto]">
                  <input aria-label={`Nome da opção ${k + 1}`} placeholder="Ex.: Bacon" value={o.name} maxLength={80} onChange={(e) => set({ name: e.target.value })} className={inputClass} />
                  <input aria-label={`Valor extra da opção ${k + 1} em reais`} placeholder="+ R$ 0,00" inputMode="decimal" value={o.price} onChange={(e) => set({ price: e.target.value })} className={cn(inputClass, "tabular")} />
                  <span className="col-span-2 flex items-center justify-end sm:col-span-1">
                    <span className="mr-1 text-xs text-muted sm:hidden">{o.available ? "Disponível" : "Esgotada"}</span>
                    <Toggle label={`${o.name || "Opção"} disponível`} checked={o.available} onChange={(available) => set({ available })} />
                    <IconButton label="Remover opção" onClick={() => patch(i, { options: g.options.filter((x) => x.id !== o.id) })}><X className="size-4" /></IconButton>
                  </span>
                </li>
              );
            })}
          </ul>
          <Button variant="ghost" size="md" className="justify-self-start" disabled={g.options.length >= 40} onClick={() => patch(i, { options: [...g.options, emptyOption()] })}>
            <Plus aria-hidden className="size-4" /> Nova opção
          </Button>
          {errors[`group.${i}`] && <p role="alert" className="text-sm font-medium text-bad">{errors[`group.${i}`]}</p>}
        </fieldset>
      ))}
      {groups.length < 12 && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => onChange([...groups, newGroup("", 1, 1)])}><Plus aria-hidden className="size-4" /> Escolha obrigatória</Button>
          <Button variant="outline" onClick={() => onChange([...groups, newGroup("Adicionais", 0, 5)])}><Plus aria-hidden className="size-4" /> Adicionais</Button>
        </div>
      )}
    </div>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-1">
      <span className="mr-1 text-sm font-semibold">{label}</span>
      <IconButton label={`Diminuir ${label.toLowerCase()}`} className="border border-line" disabled={value <= min} onClick={() => onChange(value - 1)}><Minus className="size-4" /></IconButton>
      <output aria-label={label} className="w-8 text-center font-ticket text-lg">{value}</output>
      <IconButton label={`Aumentar ${label.toLowerCase()}`} className="border border-line" disabled={value >= max} onClick={() => onChange(value + 1)}><Plus className="size-4" /></IconButton>
    </div>
  );
}
