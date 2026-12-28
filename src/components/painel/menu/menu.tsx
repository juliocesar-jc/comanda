"use client";
import { ChevronDown, ChevronUp, Eye, EyeOff, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { Photo } from "@/components/ui/photo";
import { Sheet } from "@/components/ui/sheet";
import { money, slugify } from "@/domain/format";
import type { Category, Product } from "@/domain/types";
import { cn } from "@/lib/cn";
import { deleteCategory, saveCategory, saveProduct } from "@/server/actions/store";
import { run } from "../run";
import { Page } from "../shared";
import { Confirm, IconButton, Toggle } from "../ui";
import { type Editing, ProductEditor } from "./product-editor";

type Change = { kind: "product"; id: string; available: boolean } | { kind: "category"; id: string; visible: boolean } | { kind: "order"; ids: string[] };

export function Menu({ categories: saved, products: savedProducts, limit }: { categories: Category[]; products: Product[]; limit: number }) {
  const [data, apply] = useOptimistic({ categories: saved, products: savedProducts }, (d, c: Change) => {
    if (c.kind === "product") return { ...d, products: d.products.map((p) => (p.id === c.id ? { ...p, available: c.available } : p)) };
    if (c.kind === "category") return { ...d, categories: d.categories.map((x) => (x.id === c.id ? { ...x, visible: c.visible } : x)) };
    return { ...d, categories: c.ids.map((id) => d.categories.find((x) => x.id === id)!) };
  });
  const { categories, products } = data;
  const [moving, start] = useTransition();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Editing | null>(null);
  const [category, setCategory] = useState<Category | "nova" | null>(null);
  const [removing, setRemoving] = useState<Category | null>(null);

  const wanted = slugify(query);
  const matches = (p: Product) => !wanted || slugify(p.name).includes(wanted);
  const full = products.length >= limit;

  const availability = (p: Product, available: boolean) =>
    start(async () => {
      apply({ kind: "product", id: p.id, available });
      await run(() => saveProduct(p.id, { ...p, available }), available ? `${p.name} disponível` : `${p.name} marcado como esgotado`);
    });
  const visibility = (c: Category) =>
    start(async () => {
      apply({ kind: "category", id: c.id, visible: !c.visible });
      await run(() => saveCategory(c.id, { ...c, visible: !c.visible }), c.visible ? "Categoria escondida da loja" : "Categoria visível na loja");
    });
  const move = (index: number, by: number) =>
    start(async () => {
      const list = [...categories];
      [list[index], list[index + by]] = [list[index + by], list[index]];
      apply({ kind: "order", ids: list.map((c) => c.id) });
      for (const [position, c] of list.entries()) {
        if (c.position === position) continue;
        const result = await run(() => saveCategory(c.id, { ...c, position }));
        if (!result.ok) return;
      }
    });
  const newProduct = (categoryId = categories[0]?.id) => (categoryId ? setEditing({ product: null, categoryId }) : setCategory("nova"));

  const shown = categories.filter((c) => !wanted || products.some((p) => p.categoryId === c.id && matches(p)));

  return (
    <Page
      title="Cardápio"
      lead={`${products.length} de ${limit} produtos do seu plano.`}
      actions={
        <>
          <Button variant="outline" onClick={() => setCategory("nova")}>Nova categoria</Button>
          <Button onClick={() => newProduct()} disabled={full}><Plus aria-hidden className="size-4" /> Novo produto</Button>
        </>
      }
    >
      {full && <p className="mb-4 rounded-control bg-copy-yellow px-3 py-2.5 text-sm font-semibold text-[#171a3b]">Você chegou ao limite de produtos do plano. Fale com o suporte para aumentar.</p>}
      {categories.length === 0 ? (
        <div className="ticket-edge mx-auto max-w-md bg-surface px-6 py-10 text-center">
          <h2 className="text-2xl font-extrabold">Monte seu cardápio</h2>
          <p className="mt-2 text-muted">Comece por uma categoria, como “Lanches” ou “Bebidas”. Depois coloque os produtos dentro dela.</p>
          <Button size="lg" className="mt-5" onClick={() => setCategory("nova")}>Criar primeira categoria</Button>
        </div>
      ) : (
        <>
          <div className="relative mb-6">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
            <input type="search" aria-label="Buscar produto" placeholder="Buscar produto" value={query} onChange={(e) => setQuery(e.target.value)} className={cn(inputClass, "pl-10")} />
          </div>
          {shown.length === 0 && <p role="status" className="py-10 text-center text-muted">Nenhum produto com “{query}”.</p>}
          <div className="grid gap-8">
            {shown.map((c) => {
              const index = categories.indexOf(c);
              const items = products.filter((p) => p.categoryId === c.id && matches(p));
              return (
                <section key={c.id} aria-label={c.name}>
                  <header className="mb-2 flex flex-wrap items-center gap-x-2 border-b-2 border-ink/80 pb-1">
                    <h2 className="min-w-0 flex-1 basis-40 truncate text-xl font-bold">
                      {c.name}
                      <span className="ml-2 font-ticket text-sm font-normal text-muted">{items.length}</span>
                      {!c.visible && <span className="ml-2 rounded bg-copy-pink px-1.5 py-0.5 align-middle font-sans text-xs font-bold text-[#171a3b]">Escondida</span>}
                    </h2>
                    {!wanted && (
                      <div className="ml-auto flex">
                        <IconButton label="Subir categoria" disabled={index === 0 || moving} onClick={() => move(index, -1)}><ChevronUp className="size-4" /></IconButton>
                        <IconButton label="Descer categoria" disabled={index === categories.length - 1 || moving} onClick={() => move(index, 1)}><ChevronDown className="size-4" /></IconButton>
                        <IconButton label={c.visible ? "Esconder da loja" : "Mostrar na loja"} onClick={() => visibility(c)}>{c.visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}</IconButton>
                        <IconButton label="Renomear categoria" onClick={() => setCategory(c)}><Pencil className="size-4" /></IconButton>
                        <IconButton label="Excluir categoria" onClick={() => setRemoving(c)}><Trash2 className="size-4" /></IconButton>
                      </div>
                    )}
                  </header>
                  <ul className={cn("divide-y divide-line", !c.visible && "opacity-60")}>
                    {items.map((p) => (
                      <li key={p.id} className="flex items-center gap-2">
                        <button type="button" onClick={() => setEditing({ product: p, categoryId: p.categoryId })} className="flex min-w-0 flex-1 items-center gap-3 rounded-control py-2.5 text-left hover:bg-wash">
                          <span className={cn("relative size-14 shrink-0 overflow-hidden rounded-control", !p.available && "grayscale")}>
                            <Photo src={p.imageUrl} alt="" sizes="56px" />
                          </span>
                          <span className="min-w-0">
                            <span className="line-clamp-2 leading-snug font-semibold break-words">{p.name}</span>
                            <span className="tabular flex flex-wrap items-baseline gap-x-2 text-sm">
                              {money(p.promoPriceCents ?? p.priceCents)}
                              {p.promoPriceCents !== null && <s className="text-muted">{money(p.priceCents)}</s>}
                              {p.featured && <span className="text-xs font-bold text-accent">Destaque</span>}
                            </span>
                          </span>
                        </button>
                        <span className="grid shrink-0 justify-items-center">
                          <Toggle label={`${p.name} disponível`} checked={p.available} onChange={(v) => availability(p, v)} />
                          <span aria-hidden className={cn("-mt-1.5 text-[11px] font-semibold", p.available ? "text-muted" : "text-bad")}>{p.available ? "Disponível" : "Esgotado"}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  {!wanted && (
                    <Button variant="ghost" className="mt-1 text-accent" disabled={full} onClick={() => newProduct(c.id)}><Plus aria-hidden className="size-4" /> Adicionar em {c.name}</Button>
                  )}
                </section>
              );
            })}
          </div>
        </>
      )}

      <ProductEditor editing={editing} categories={categories} products={products} onClose={() => setEditing(null)} />
      {category && <CategoryForm category={category === "nova" ? null : category} next={Math.max(-1, ...categories.map((c) => c.position)) + 1} onClose={() => setCategory(null)} />}
      <Confirm
        open={!!removing}
        title={`Excluir ${removing?.name ?? "categoria"}?`}
        body={products.some((p) => p.categoryId === removing?.id) ? "Esta categoria ainda tem produtos. Mova ou exclua os produtos antes." : "A categoria sai do cardápio para sempre."}
        action="Excluir categoria"
        onClose={() => setRemoving(null)}
        onConfirm={() => { const id = removing!.id; void run(() => deleteCategory(id), "Categoria excluída"); }}
      />
    </Page>
  );
}

function CategoryForm({ category, next, onClose }: { category: Category | null; next: number; onClose: () => void }) {
  const [name, setName] = useState(category?.name ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("Dê um nome à categoria");
    setBusy(true);
    const result = await run(() => saveCategory(category?.id ?? null, { name, position: category?.position ?? next, visible: category?.visible ?? true }), category ? "Categoria salva" : "Categoria criada");
    setBusy(false);
    if (result.ok) onClose();
  };
  return (
    <Sheet open onClose={onClose} title={category ? "Renomear categoria" : "Nova categoria"}>
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <Field label="Nome" autoFocus maxLength={60} value={name} error={error} placeholder="Ex.: Lanches" onChange={(e) => setName(e.target.value)} />
        <Button type="submit" size="lg" loading={busy}>Salvar</Button>
      </form>
    </Sheet>
  );
}
