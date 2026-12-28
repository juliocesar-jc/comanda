"use client";
import { Plus, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Photo } from "@/components/ui/photo";
import type { Category, Product, Theme } from "@/domain/types";
import { cn } from "@/lib/cn";
import { OpenProduct } from "./ordering";
import { PriceTag } from "./price-tag";
import { NoPhoto, Tags } from "./product-bits";

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

type Props = { title: string; categories: Category[]; products: Product[]; layout: Theme["menuLayout"] };

export function Menu({ title, categories, products, layout }: Props) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(categories[0]?.id ?? "");
  const nav = useRef<HTMLElement>(null);
  const chips = useRef<HTMLUListElement>(null);
  const root = useRef<HTMLElement>(null);

  const terms = fold(query).split(/\s+/).filter(Boolean);
  const matches = (p: Product, category: string) => {
    const text = fold(`${p.name} ${p.description} ${p.tags.join(" ")} ${category}`);
    return terms.every((t) => text.includes(t));
  };
  const groups = categories
    .map((c) => ({ ...c, products: products.filter((p) => p.categoryId === c.id && matches(p, c.name)) }))
    .filter((c) => c.products.length > 0);
  const found = groups.reduce((s, g) => s + g.products.length, 0);

  useEffect(() => {
    let frame = 0;
    const spy = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const line = (nav.current?.getBoundingClientRect().bottom ?? 0) + 48;
        const sections = [...(root.current?.querySelectorAll<HTMLElement>("[data-category]") ?? [])];
        const current = sections.filter((s) => s.getBoundingClientRect().top <= line).at(-1) ?? sections[0];
        if (current) setActive(current.dataset.category!);
      });
    };
    spy();
    window.addEventListener("scroll", spy, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", spy);
    };
  }, [query]);

  useEffect(() => {
    const list = chips.current;
    const chip = list?.querySelector<HTMLElement>("[aria-current]");
    if (list && chip) list.scrollTo({ left: chip.offsetLeft - list.clientWidth / 2 + chip.clientWidth / 2, behavior: "smooth" });
  }, [active]);

  function search(value: string) {
    setQuery(value);
    // Keep the results in view when the list below shrinks.
    const top = root.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) root.current?.scrollIntoView();
  }

  return (
    <section ref={root} id="cardapio" aria-labelledby="cardapio-title" className="scroll-mt-0">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-4 pt-10 pb-3 lg:px-0">
        <h2 id="cardapio-title" className="font-display text-4xl font-bold sm:text-5xl">{title}</h2>
        <div role="search" className="relative w-full sm:w-72">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
            aria-label="Buscar no cardápio"
            placeholder="Buscar no cardápio"
            className="h-12 w-full rounded-control border border-line bg-surface pr-12 pl-10 text-base placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button type="button" aria-label="Limpar busca" onClick={() => setQuery("")} className="absolute top-0.5 right-0.5 grid size-11 place-items-center">
              <X className="size-5" />
            </button>
          )}
        </div>
      </div>
      <p className="sr-only" role="status">{query ? `${found} ${found === 1 ? "item encontrado" : "itens encontrados"}` : ""}</p>

      <nav ref={nav} aria-label="Categorias" className="sticky top-0 z-20 border-b-2 border-ink bg-paper">
        <ul ref={chips} className="relative flex gap-1 overflow-x-auto px-2 no-scrollbar lg:px-0">
          {groups.map((c) => (
            <li key={c.id} className="shrink-0">
              <a
                href={`#cat-${c.id}`}
                aria-current={active === c.id ? "true" : undefined}
                className={cn("relative flex h-13 items-center px-3 text-[15px] font-semibold text-muted transition hover:text-ink", active === c.id && "text-ink after:absolute after:inset-x-3 after:bottom-0 after:h-1.5 after:bg-accent")}
              >
                {c.name}
              </a>
            </li>
          ))}
          {groups.length === 0 && <li className="flex h-13 items-center px-3 text-muted">Nada por aqui</li>}
        </ul>
      </nav>

      {groups.length === 0 ? (
        <div className="px-4 py-16 text-center">
          <p className="font-display text-2xl font-bold">{query ? `Não achamos “${query}”` : "O cardápio está sendo montado"}</p>
          {query && (
            <button type="button" onClick={() => setQuery("")} className="mt-3 h-11 px-3 font-semibold underline underline-offset-4">
              Ver o cardápio inteiro
            </button>
          )}
        </div>
      ) : (
        groups.map((c) => (
          <section key={c.id} id={`cat-${c.id}`} data-category={c.id} aria-labelledby={`h-${c.id}`} className="scroll-mt-28 px-4 pt-8 lg:px-0">
            <h3 id={`h-${c.id}`} className="flex items-baseline gap-3 font-display text-2xl font-bold sm:text-3xl">
              {c.name}
              <span aria-hidden className="flex-1 border-b-2 border-dashed border-line" />
              <span className="font-ticket text-sm font-normal text-muted">
                {c.products.length}
                <span className="sr-only">{c.products.length === 1 ? " item" : " itens"}</span>
              </span>
            </h3>
            <ul className={cn(layout === "grade" && "mt-4 grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-4 xl:grid-cols-4", layout === "lista" && "xl:grid xl:grid-cols-2 xl:gap-x-10", layout === "destaque" && "mt-5 grid gap-x-10 gap-y-10 md:grid-cols-2")}>
              {c.products.map((p, i) => (
                <Item key={p.id} product={p} layout={layout} flip={i % 2 === 1} />
              ))}
            </ul>
          </section>
        ))
      )}
    </section>
  );
}

function Name({ product }: { product: Product }) {
  return product.available ? <OpenProduct id={product.id}>{product.name}</OpenProduct> : <>{product.name}</>;
}

const SoldOut = () => (
  <span className="inline-block -rotate-3 rounded-sm border-2 border-current px-1.5 font-ticket text-xs font-medium uppercase">Esgotado</span>
);

function Item({ product, layout, flip }: { product: Product; layout: Theme["menuLayout"]; flip: boolean }) {
  const off = !product.available;
  const zoom = !off && "transition duration-500 ease-out-soft group-hover:scale-[1.04]";

  if (layout === "grade")
    return (
      <li className="group relative flex min-w-0 flex-col">
        <div className={cn("relative aspect-[4/5] overflow-hidden rounded-card", off && "opacity-50 grayscale")}>
          {product.imageUrl ? <Photo src={product.imageUrl} alt="" sizes="(min-width: 1280px) 210px, (min-width: 640px) 30vw, 48vw" className={cn(zoom)} /> : <NoPhoto name={product.name} />}
          {!off && (
            <span aria-hidden className="absolute right-2 bottom-2 grid size-11 place-items-center rounded-full bg-accent text-accent-ink">
              <Plus className="size-5" />
            </span>
          )}
        </div>
        <h4 className="mt-2.5 text-[17px] leading-snug font-semibold"><Name product={product} /></h4>
        <Tags product={product} />
        {product.description && <p className="mt-0.5 line-clamp-2 text-sm text-muted">{product.description}</p>}
        <div className="mt-auto pt-1.5">{off ? <SoldOut /> : <PriceTag product={product} />}</div>
      </li>
    );

  if (layout === "destaque")
    return (
      <li className={cn("group relative grid gap-4 md:items-center md:gap-8", product.imageUrl ? "md:col-span-2 md:grid-cols-[1.25fr_1fr]" : "content-start border-b-2 border-dashed border-line pb-6")}>
        {product.imageUrl && (
          <div className={cn("relative aspect-[4/3] overflow-hidden rounded-card", flip && "md:order-2", off && "opacity-50 grayscale")}>
            <Photo src={product.imageUrl} alt="" sizes="(min-width: 1024px) 500px, (min-width: 768px) 55vw, 100vw" className={cn(zoom)} />
          </div>
        )}
        <div className={cn("min-w-0", off && "opacity-60")}>
          <Tags product={product} />
          <h4 className="mt-1 font-display text-3xl leading-[1.05] font-bold text-balance sm:text-4xl"><Name product={product} /></h4>
          {product.description && <p className="mt-2 text-[17px] leading-relaxed text-muted">{product.description}</p>}
          <div className="mt-4 flex items-center justify-between gap-3">
            {off ? <SoldOut /> : <PriceTag product={product} className="text-xl" />}
            {!off && (
              <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-accent-ink">
                <Plus className="size-6" />
              </span>
            )}
          </div>
        </div>
      </li>
    );

  return (
    <li className={cn("group relative flex gap-4 border-b border-line py-4", off && "text-muted")}>
      <div className="flex min-w-0 flex-1 flex-col">
        <h4 className="text-lg leading-snug font-semibold"><Name product={product} /></h4>
        <Tags product={product} />
        {product.description && <p className="mt-1 line-clamp-2 text-[15px] text-muted">{product.description}</p>}
        <div className="mt-auto pt-2">{off ? <SoldOut /> : <PriceTag product={product} />}</div>
      </div>
      <div className={cn("relative size-28 shrink-0 self-start overflow-hidden rounded-control sm:size-32", off && "opacity-50 grayscale")}>
        {product.imageUrl ? <Photo src={product.imageUrl} alt="" sizes="128px" className={cn(zoom)} /> : <NoPhoto name={product.name} />}
        {!off && (
          <span aria-hidden className="absolute right-1.5 bottom-1.5 grid size-8 place-items-center rounded-full bg-accent text-accent-ink">
            <Plus className="size-4" />
          </span>
        )}
      </div>
    </li>
  );
}
