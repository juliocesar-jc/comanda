"use client";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Select, Switch, TextArea } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { parseMoney } from "@/domain/format";
import { type Category, type Product, productInput } from "@/domain/types";
import { cn } from "@/lib/cn";
import { deleteProduct, saveProduct } from "@/server/actions/store";
import { ImageUpload } from "../image-upload";
import { run } from "../run";
import { Confirm, MoneyField } from "../ui";
import { CardPreview } from "./card-preview";
import { fromDraft, toDraft } from "./draft";
import { OptionGroups } from "./option-groups";

const suggestions = ["Novo", "Vegetariano", "Vegano", "Picante", "Sem glúten", "Sem lactose"];

export type Editing = { product: Product | null; categoryId: string };

export function ProductEditor({ editing, categories, products, onClose }: { editing: Editing | null; categories: Category[]; products: Product[]; onClose: () => void }) {
  return editing ? <Editor key={editing.product?.id ?? "novo"} editing={editing} categories={categories} products={products} onClose={onClose} /> : null;
}

function Editor({ editing, categories, products, onClose }: { editing: Editing; categories: Category[]; products: Product[]; onClose: () => void }) {
  const { product } = editing;
  const [draft, setDraft] = useState(() => toDraft(product, editing.categoryId));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"save" | "photo" | null>(null);
  const [removing, setRemoving] = useState(false);
  const set = (change: Partial<typeof draft>) => setDraft((d) => ({ ...d, ...change }));

  const save = async () => {
    const moved = product?.categoryId !== draft.categoryId;
    const position = !product || moved ? Math.max(-1, ...products.filter((p) => p.categoryId === draft.categoryId).map((p) => p.position)) + 1 : product.position;
    const { errors: found, product: value } = fromDraft(draft, position);
    const parsed = productInput.safeParse(value);
    if (!parsed.success)
      for (const issue of parsed.error.issues) found[String(issue.path[0])] ??= "Confira este campo";
    setErrors(found);
    if (Object.keys(found).length) {
      requestAnimationFrame(() => document.querySelector("dialog[open] [role=alert]")?.scrollIntoView({ block: "center" }));
      return;
    }
    setBusy("save");
    const result = await run(() => saveProduct(product?.id ?? null, value), product ? "Produto salvo" : "Produto criado");
    setBusy(null);
    if (result.ok) onClose();
    else setErrors(result.fields ?? {});
  };

  const price = parseMoney(draft.price);
  const promo = draft.promo.trim() ? parseMoney(draft.promo) : null;

  return (
    <>
      <Sheet
        open
        wide
        onClose={onClose}
        title={product ? "Editar produto" : "Novo produto"}
        footer={
          <div className="flex items-center justify-between gap-2">
            {product ? (
              <Button variant="danger" onClick={() => setRemoving(true)}><Trash2 aria-hidden className="size-4" /> Excluir</Button>
            ) : <span />}
            <Button size="lg" onClick={save} loading={busy === "save"} disabled={busy === "photo"}>
              {product ? "Salvar produto" : "Criar produto"}
            </Button>
          </div>
        }
      >
        <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); void save(); }} noValidate>
          <Field label="Nome" value={draft.name} maxLength={100} error={errors.name} placeholder="Ex.: X-salada da casa" onChange={(e) => set({ name: e.target.value })} />
          <TextArea label="Descrição" value={draft.description} maxLength={500} error={errors.description} placeholder="O que vem no prato, do jeito que você falaria no balcão" onChange={(e) => set({ description: e.target.value })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <MoneyField label="Preço" value={draft.price} error={errors.priceCents} onChange={(v) => set({ price: v })} />
            <MoneyField label="Preço promocional" optional value={draft.promo} error={errors.promoPriceCents} onChange={(v) => set({ promo: v })} />
          </div>
          <Select label="Categoria" value={draft.categoryId} error={errors.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <ImageUpload label="Foto" shape="square" value={draft.imageUrl} onChange={(imageUrl) => set({ imageUrl })} onBusy={(b) => setBusy(b ? "photo" : null)} />

          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Selos</legend>
            <div className="flex flex-wrap gap-2">
              {[...new Set([...suggestions, ...draft.tags])].map((tag) => {
                const on = draft.tags.includes(tag);
                return (
                  <button key={tag} type="button" aria-pressed={on} disabled={!on && draft.tags.length >= 6} onClick={() => set({ tags: on ? draft.tags.filter((t) => t !== tag) : [...draft.tags, tag] })} className={cn("min-h-11 rounded-full border px-3.5 text-sm font-semibold disabled:opacity-40", on ? "border-ink bg-ink text-paper" : "border-line bg-surface")}>
                    {tag}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <div className="grid gap-3">
            <Switch label="Disponível" hint="Desligue quando acabar" checked={draft.available} onChange={(available) => set({ available })} />
            <Switch label="Destacar na loja" hint="Aparece na área de destaques" checked={draft.featured} onChange={(featured) => set({ featured })} />
          </div>

          <div className="tear-line grid gap-3 pt-4">
            <div>
              <h3 className="text-lg font-bold">Opções e adicionais</h3>
              <p className="text-sm text-muted">Perguntas que o cliente responde ao pedir, como tamanho, ponto ou extras.</p>
            </div>
            <OptionGroups groups={draft.groups} errors={errors} onChange={(groups) => set({ groups })} />
          </div>

          <div className="tear-line pt-4">
            <p className="mb-2 text-sm font-semibold">Como o cliente vê</p>
            <CardPreview name={draft.name} description={draft.description} imageUrl={draft.imageUrl} tags={draft.tags} priceCents={price} promoCents={promo !== null && price !== null && promo < price ? promo : null} from={draft.groups.some((g) => g.min > 0 && g.options.some((o) => (parseMoney(o.price) ?? 0) > 0))} />
          </div>
          <button type="submit" className="sr-only" tabIndex={-1} aria-hidden>Salvar</button>
        </form>
      </Sheet>
      <Confirm
        open={removing}
        title="Excluir este produto?"
        body={<>{product?.name} sai do cardápio para sempre. Se só acabou por hoje, desligue a chave “Disponível”.</>}
        action="Excluir produto"
        onClose={() => setRemoving(false)}
        onConfirm={async () => {
          const result = await run(() => deleteProduct(product!.id), "Produto excluído");
          if (result.ok) onClose();
        }}
      />
    </>
  );
}
