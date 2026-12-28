"use client";
import { ArrowRight, ReceiptText, X } from "lucide-react";
import Link from "next/link";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { money } from "@/domain/format";
import type { Product } from "@/domain/types";
import { cn } from "@/lib/cn";
import { droppedMessage, priceCart, reconcile, setTable, useCart, useHydrated } from "./cart";
import styles from "./loja.module.css";
import { ProductSheet, type SheetTarget } from "./product-sheet";
import { Ticket } from "./ticket";

type Api = { open: (productId: string, lineKey?: string) => void };
const Context = createContext<Api>({ open: () => {} });
export const useOrdering = () => useContext(Context);

/** Stretches over its positioned parent, so the whole item opens the product. */
export function OpenProduct({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  const { open } = useOrdering();
  return (
    <button type="button" aria-haspopup="dialog" onClick={() => open(id)} className={cn("text-left after:absolute after:inset-0 after:z-10", className)}>
      {children}
    </button>
  );
}

type Props = { slug: string; storeName: string; products: Product[]; tables: number; children: ReactNode };

export function Ordering({ slug, storeName, products, tables, children }: Props) {
  const cart = useCart(slug);
  const hydrated = useHydrated();
  const [target, setTarget] = useState<SheetTarget | null>(null);
  const [review, setReview] = useState(false);

  useEffect(() => {
    const dropped = reconcile(slug, products);
    if (dropped) toast(droppedMessage(dropped), "bad");
  }, [slug, products]);

  // Read on the client so the page itself stays static.
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("mesa");
    const table = Number(raw);
    if (raw && Number.isInteger(table) && table >= 1 && table <= tables) setTable(slug, table);
  }, [slug, tables]);

  // The router keeps left pages alive, so an open dialog would stay open behind the next page.
  useEffect(
    () => () => {
      setReview(false);
      setTarget(null);
    },
    [],
  );

  const open: Api["open"] = (productId, lineKey) => {
    const product = products.find((p) => p.id === productId);
    if (!product?.available) return;
    setReview(false);
    setTarget((t) => ({ product, line: cart.lines.find((l) => l.key === lineKey), id: (t?.id ?? 0) + 1 }));
  };

  const lines = priceCart(products, cart.lines);
  const total = lines.reduce((s, l) => s + l.totalCents, 0);
  const count = lines.reduce((s, l) => s + l.quantity, 0);
  const table = tables > 0 ? cart.table : null;
  const checkout = `/loja/${slug}/finalizar`;
  const ticket = <Ticket slug={slug} storeName={storeName} lines={lines} added={cart.added} total={total} table={table} />;

  return (
    <Context.Provider value={{ open }}>
      {table !== null && (
        <div className="sticky top-0 z-30 flex items-center justify-center gap-2 bg-ink py-0.5 pr-1 pl-4 text-paper [&+div_nav]:top-12">
          <p className="font-ticket text-sm uppercase">Mesa {table} · seu pedido vai para a mesa</p>
          <button type="button" aria-label="Sair do modo mesa" onClick={() => setTable(slug, null)} className="grid size-11 place-items-center rounded-full">
            <X className="size-4" />
          </button>
        </div>
      )}
      <div className="mx-auto max-w-[1280px] lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-10 lg:px-8">
        <div className="min-w-0">{children}</div>
        <aside aria-label="Sua comanda" className="sticky top-4 hidden max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain pt-10 pb-4 lg:block">
          {ticket}
          {count > 0 && (
            <Link href={checkout} className={buttonClass({ size: "lg" }, "mt-3 w-full")}>
              Finalizar pedido <ArrowRight className="size-5" />
            </Link>
          )}
        </aside>
      </div>

      {hydrated && count > 0 && (
        <>
          <div aria-hidden className="h-24 lg:hidden" />
          <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
            <button
              key={cart.added?.n ?? 0}
              type="button"
              onClick={() => setReview(true)}
              className={cn(
                "mx-auto flex h-16 w-full max-w-md items-center gap-3 rounded-control bg-accent px-4 text-left text-accent-ink shadow-[0_8px_30px_-8px_rgb(0_0_0/0.45)]",
                cart.added && styles.bump,
              )}
            >
              <ReceiptText className="size-6 shrink-0" />
              <span className="grid flex-1 leading-tight">
                <span className="font-semibold">Ver comanda</span>
                <span className="text-sm opacity-90">{count === 1 ? "1 item" : `${count} itens`}</span>
              </span>
              <span className="font-ticket text-lg tabular">{money(total)}</span>
            </button>
          </div>
        </>
      )}

      <Sheet
        open={review}
        onClose={() => setReview(false)}
        title="Sua comanda"
        footer={
          count > 0 ? (
            <Link href={checkout} onClick={() => setReview(false)} className={buttonClass({ size: "lg" }, "w-full")}>
              Finalizar pedido <ArrowRight className="size-5" />
            </Link>
          ) : (
            <Button size="lg" variant="outline" className="w-full" onClick={() => setReview(false)}>
              Voltar ao cardápio
            </Button>
          )
        }
      >
        {ticket}
      </Sheet>
      <ProductSheet slug={slug} target={target} onClose={() => setTarget(null)} />
    </Context.Provider>
  );
}
