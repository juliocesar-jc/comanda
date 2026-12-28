"use client";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { Photo } from "@/components/ui/photo";
import { Sheet } from "@/components/ui/sheet";
import { money } from "@/domain/format";
import { priceLine } from "@/domain/pricing";
import type { OptionGroup, Product } from "@/domain/types";
import { cn } from "@/lib/cn";
import type { Line } from "./cart";
import { saveLine } from "./cart";
import { PriceTag } from "./price-tag";
import { Stepper } from "./stepper";

const rule = (g: OptionGroup) => {
  if (g.min === g.max) return `Escolha ${g.min}`;
  if (g.min === 0) return g.max === 1 ? "Opcional, escolha 1" : `Até ${g.max}`;
  return `De ${g.min} a ${g.max}`;
};

export type SheetTarget = { product: Product; line?: Line; id: number };

export function ProductSheet({ slug, target, onClose }: { slug: string; target: SheetTarget | null; onClose: () => void }) {
  // Keyed by id so every opening starts from a clean form.
  return target ? <Form key={target.id} slug={slug} {...target} onClose={onClose} /> : null;
}

function Form({ slug, product, line, onClose }: { slug: string; product: Product; line?: Line; onClose: () => void }) {
  const [chosen, setChosen] = useState<string[]>(line?.optionIds ?? []);
  const [quantity, setQuantity] = useState(line?.quantity ?? 1);
  const [note, setNote] = useState(line?.note ?? "");
  const [missing, setMissing] = useState<string | null>(null);
  const [open, setOpen] = useState(true);
  const groups = useRef(new Map<string, HTMLFieldSetElement>());

  const count = (g: OptionGroup) => g.options.filter((o) => chosen.includes(o.id)).length;
  const draft = { productId: product.id, quantity, optionIds: chosen, note: note.trim() };
  // Same pricing function as the cart and the server, without the minimums while the customer is still choosing.
  const total = priceLine({ ...product, optionGroups: product.optionGroups.map((g) => ({ ...g, min: 0 })) }, draft).totalCents;
  const soldOut = product.optionGroups.some((g) => g.options.filter((o) => o.available).length < g.min);

  function pick(group: OptionGroup, id: string) {
    setMissing(null);
    const others = chosen.filter((c) => !group.options.some((o) => o.id === c));
    const mine = chosen.filter((c) => group.options.some((o) => o.id === c));
    if (mine.includes(id)) {
      if (group.max === 1 && group.min > 0) return;
      setChosen(chosen.filter((c) => c !== id));
    } else if (group.max === 1) setChosen([...others, id]);
    else if (mine.length < group.max) setChosen([...chosen, id]);
  }

  function submit() {
    const group = product.optionGroups.find((g) => count(g) < g.min);
    if (group) {
      setMissing(group.id);
      const el = groups.current.get(group.id);
      el?.scrollIntoView({ block: "start", behavior: "smooth" });
      el?.querySelector<HTMLInputElement>("input:not(:disabled)")?.focus({ preventScroll: true });
      return;
    }
    saveLine(slug, draft, line?.key);
    // Closing the dialog, instead of unmounting it, returns focus to where it was.
    setOpen(false);
  }

  const missingGroup = product.optionGroups.find((g) => g.id === missing);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={product.name}
      footer={
        <div className="grid gap-2">
          <p role="alert" className="text-sm font-semibold text-bad empty:hidden">
            {missingGroup ? `Falta escolher em "${missingGroup.name}"` : ""}
          </p>
          <div className="flex items-center gap-3">
            <Stepper value={quantity} onChange={setQuantity} name={product.name} />
            <Button size="lg" className="min-w-0 flex-1 justify-between!" onClick={submit} disabled={soldOut}>
              <span>{soldOut ? "Esgotado" : line ? "Atualizar" : "Adicionar"}</span>
              <span className="font-ticket tabular">{money(total)}</span>
            </Button>
          </div>
        </div>
      }
    >
      {product.imageUrl && (
        <div className="relative -mx-5 -mt-5 mb-4 aspect-[4/3] sm:aspect-[16/10]">
          <Photo src={product.imageUrl} alt={product.name} sizes="(min-width: 640px) 32rem, 100vw" />
        </div>
      )}
      {product.description && <p className="text-muted">{product.description}</p>}
      <PriceTag product={product} className="mt-2 text-lg" />

      {product.optionGroups.map((group) => (
        <fieldset
          key={group.id}
          ref={(el) => {
            if (el) groups.current.set(group.id, el);
          }}
          className="mt-6 scroll-mt-2"
        >
          <legend className="float-left mb-1 flex w-full items-baseline justify-between gap-3 border-b-2 border-ink pb-2">
            <span className="font-display text-xl font-bold">{group.name}</span>
            <span className={cn("shrink-0 rounded-sm px-1.5 py-0.5 font-ticket text-xs uppercase", missing === group.id ? "bg-bad text-white" : group.min > count(group) ? "bg-ink text-paper" : "text-muted")}>
              {rule(group)}
              {group.min > 0 && count(group) < group.min && " · obrigatório"}
            </span>
          </legend>
          <div className="clear-both">
            {group.options.map((option) => {
              const checked = chosen.includes(option.id);
              const full = group.max > 1 && !checked && count(group) >= group.max;
              const disabled = !option.available || full;
              return (
                <label key={option.id} className={cn("flex min-h-12 items-center gap-3 border-b border-dashed border-line py-1.5", disabled && "cursor-default! opacity-45")}>
                  <input
                    type={group.max === 1 ? "radio" : "checkbox"}
                    name={group.id}
                    checked={checked}
                    disabled={disabled}
                    onChange={() => pick(group, option.id)}
                    onClick={() => group.max === 1 && checked && pick(group, option.id)}
                    className="size-5 shrink-0 accent-(--accent)"
                  />
                  <span className="min-w-0 flex-1">
                    {option.name}
                    {!option.available && <span className="ml-2 text-sm">esgotado</span>}
                  </span>
                  {option.priceCents > 0 && <span className="shrink-0 font-ticket text-sm tabular">+ {money(option.priceCents)}</span>}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}

      <label className="mt-6 grid gap-1.5">
        <span className="text-sm font-semibold">Alguma observação?</span>
        <textarea rows={2} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex.: sem cebola, molho à parte" className={inputClass} />
      </label>
    </Sheet>
  );
}
