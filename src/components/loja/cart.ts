"use client";
import { useSyncExternalStore } from "react";
import { PricingError, priceLine } from "@/domain/pricing";
import type { CartLine, Product } from "@/domain/types";

/** Cart kept in the browser, one per store. Prices are never stored: they come from the menu. */
export type Line = CartLine & { key: string };
export type Cart = { lines: Line[]; table: number | null; tableAt: number; added: { key: string; n: number } | null };

const EMPTY: Cart = { lines: [], table: null, tableAt: 0, added: null };
/** A scanned table is forgotten after a while, so it cannot follow the customer home. */
const TABLE_TTL = 6 * 60 * 60 * 1000;

const storageKey = (slug: string) => `comanda:cart:${slug}`;
const carts = new Map<string, Cart>();
const listeners = new Set<() => void>();

function parse(raw: string | null): Cart {
  if (!raw) return EMPTY;
  try {
    const data = JSON.parse(raw) as Partial<Cart>;
    const lines = (Array.isArray(data?.lines) ? data.lines : []).filter(
      (l): l is Line =>
        !!l &&
        typeof l.key === "string" &&
        typeof l.productId === "string" &&
        Number.isInteger(l.quantity) &&
        l.quantity >= 1 &&
        l.quantity <= 50 &&
        Array.isArray(l.optionIds) &&
        l.optionIds.every((o) => typeof o === "string") &&
        typeof l.note === "string",
    );
    const fresh = typeof data.tableAt === "number" && Date.now() - data.tableAt < TABLE_TTL;
    const table = fresh && Number.isInteger(data.table) ? (data.table as number) : null;
    return { lines: lines.slice(0, 60), table, tableAt: table ? (data.tableAt as number) : 0, added: null };
  } catch {
    return EMPTY;
  }
}

function read(slug: string): Cart {
  let cart = carts.get(slug);
  if (!cart) {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(storageKey(slug));
    } catch {}
    carts.set(slug, (cart = parse(raw)));
  }
  return cart;
}

function write(slug: string, cart: Cart) {
  carts.set(slug, cart);
  try {
    const { lines, table, tableAt } = cart;
    localStorage.setItem(storageKey(slug), JSON.stringify({ lines, table, tableAt }));
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (!e.key?.startsWith("comanda:cart:")) return;
    carts.delete(e.key.slice("comanda:cart:".length));
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const useCart = (slug: string) =>
  useSyncExternalStore(subscribe, () => read(slug), () => EMPTY);

const never = () => () => {};
/** False during server render and hydration, true afterwards. */
export const useHydrated = () => useSyncExternalStore(never, () => true, () => false);

const same = (a: CartLine, b: CartLine) =>
  a.productId === b.productId && a.note === b.note && [...a.optionIds].sort().join() === [...b.optionIds].sort().join();

export function saveLine(slug: string, line: CartLine, editing?: string) {
  const cart = read(slug);
  const twin = cart.lines.find((l) => l.key !== editing && same(l, line));
  const key = twin?.key ?? editing ?? Math.random().toString(36).slice(2, 10);
  const quantity = Math.min(50, line.quantity + (twin?.quantity ?? 0));
  const next = { ...line, quantity, key };
  let lines = cart.lines.filter((l) => !(twin && editing && l.key === editing));
  lines = lines.some((l) => l.key === key) ? lines.map((l) => (l.key === key ? next : l)) : [...lines, next];
  write(slug, { ...cart, lines, added: { key, n: (cart.added?.n ?? 0) + 1 } });
}

export function setQuantity(slug: string, key: string, quantity: number) {
  const cart = read(slug);
  write(slug, {
    ...cart,
    added: null,
    lines: quantity < 1 ? cart.lines.filter((l) => l.key !== key) : cart.lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(50, quantity) } : l)),
  });
}

export const setTable = (slug: string, table: number | null) =>
  write(slug, { ...read(slug), table, tableAt: table ? Date.now() : 0 });

export const clearCart = (slug: string) => write(slug, { ...read(slug), lines: [], added: null });

/** Drops lines the current menu can no longer price. Returns how many were dropped. */
export function reconcile(slug: string, products: Product[]): number {
  const cart = read(slug);
  const byId = new Map(products.map((p) => [p.id, p]));
  const lines = cart.lines.filter((line) => {
    const product = byId.get(line.productId);
    if (!product) return false;
    try {
      priceLine(product, line);
      return true;
    } catch (error) {
      if (error instanceof PricingError) return false;
      throw error;
    }
  });
  const dropped = cart.lines.length - lines.length;
  if (dropped) write(slug, { ...cart, lines, added: null });
  return dropped;
}

export const droppedMessage = (n: number) =>
  n === 1 ? "Um item saiu do cardápio e foi tirado da sua comanda" : `${n} itens saíram do cardápio e foram tirados da sua comanda`;

export function priceCart(products: Product[], lines: Line[]) {
  const byId = new Map(products.map((p) => [p.id, p]));
  return lines.flatMap((line) => {
    const product = byId.get(line.productId);
    if (!product) return [];
    try {
      return [{ key: line.key, ...priceLine(product, line) }];
    } catch {
      return [];
    }
  });
}
