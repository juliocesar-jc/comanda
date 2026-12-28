import type { CartLine, CouponInput, FulfillmentMode, Product, StoreContent, Zone } from "./types";

export type PricedLine = {
  productId: string;
  name: string;
  quantity: number;
  unitCents: number;
  totalCents: number;
  options: { group: string; name: string; priceCents: number }[];
  note: string;
};

export type Quote = {
  lines: PricedLine[];
  subtotalCents: number;
  deliveryCents: number;
  discountCents: number;
  totalCents: number;
  zone: Zone | null;
};

export class PricingError extends Error {}

export const effectivePrice = (p: Pick<Product, "priceCents" | "promoPriceCents">) =>
  p.promoPriceCents ?? p.priceCents;

/** Lowest price a customer can actually pay, counting required option groups. */
export function startingPrice(p: Product): number {
  return p.optionGroups.reduce((sum, g) => {
    const cheapest = g.options
      .filter((o) => o.available)
      .map((o) => o.priceCents)
      .sort((a, b) => a - b)
      .slice(0, g.min);
    return sum + cheapest.reduce((a, b) => a + b, 0);
  }, effectivePrice(p));
}

export function priceLine(product: Product, line: CartLine): PricedLine {
  if (!product.available) throw new PricingError(`${product.name} está indisponível`);
  const chosen = new Set(line.optionIds);
  if (chosen.size !== line.optionIds.length) throw new PricingError("Opção repetida");

  const options: PricedLine["options"] = [];
  let matched = 0;
  for (const group of product.optionGroups) {
    const picked = group.options.filter((o) => chosen.has(o.id));
    matched += picked.length;
    if (picked.some((o) => !o.available))
      throw new PricingError(`Uma opção de ${product.name} está indisponível`);
    if (picked.length < group.min || picked.length > group.max)
      throw new PricingError(`Revise "${group.name}" em ${product.name}`);
    for (const o of picked) options.push({ group: group.name, name: o.name, priceCents: o.priceCents });
  }
  if (matched !== chosen.size) throw new PricingError(`${product.name} mudou. Adicione de novo`);

  const unitCents = effectivePrice(product) + options.reduce((s, o) => s + o.priceCents, 0);
  return {
    productId: product.id,
    name: product.name,
    quantity: line.quantity,
    unitCents,
    totalCents: unitCents * line.quantity,
    options,
    note: line.note,
  };
}

export type CouponRule = Pick<CouponInput, "kind" | "value" | "minOrderCents" | "maxUses" | "expiresAt" | "active"> & {
  uses: number;
};

/** Returns a user-facing reason when the coupon cannot be used, or null when it can. */
export function couponProblem(c: CouponRule, subtotalCents: number, now: Date): string | null {
  if (!c.active) return "Cupom inativo";
  if (c.expiresAt && c.expiresAt <= now) return "Cupom vencido";
  if (c.maxUses !== null && c.uses >= c.maxUses) return "Cupom esgotado";
  if (subtotalCents < c.minOrderCents) return "O pedido não atingiu o mínimo do cupom";
  return null;
}

export function couponDiscount(c: CouponRule, subtotalCents: number, deliveryCents: number): number {
  if (c.kind === "frete") return deliveryCents;
  if (c.kind === "valor") return Math.min(c.value, subtotalCents);
  return Math.floor((subtotalCents * c.value) / 100);
}

/**
 * The single source of truth for totals. The browser uses it for display and
 * the server recomputes it from trusted content, so client prices are never used.
 */
export function quote(
  content: Pick<StoreContent, "store" | "products" | "categories">,
  input: { lines: CartLine[]; mode: FulfillmentMode; zoneId?: string; coupon?: CouponRule | null },
  now: Date,
): Quote {
  const visible = new Set(content.categories.filter((c) => c.visible).map((c) => c.id));
  const products = new Map(
    content.products.filter((p) => visible.has(p.categoryId)).map((p) => [p.id, p]),
  );
  const lines = input.lines.map((line) => {
    const product = products.get(line.productId);
    if (!product) throw new PricingError("Um item saiu do cardápio. Revise o carrinho");
    return priceLine(product, line);
  });
  const subtotalCents = lines.reduce((s, l) => s + l.totalCents, 0);

  const { fulfillment } = content.store;
  const enabled = { entrega: fulfillment.delivery, retirada: fulfillment.pickup, mesa: fulfillment.dineIn };
  if (!enabled[input.mode]) throw new PricingError("Esta forma de atendimento não está disponível");

  let zone: Zone | null = null;
  if (input.mode === "entrega" && input.zoneId) {
    zone = fulfillment.zones.find((z) => z.id === input.zoneId) ?? null;
    if (!zone) throw new PricingError("A loja não entrega neste bairro");
  }
  const deliveryCents = zone?.feeCents ?? 0;

  let discountCents = 0;
  if (input.coupon) {
    const problem = couponProblem(input.coupon, subtotalCents, now);
    if (problem) throw new PricingError(problem);
    discountCents = couponDiscount(input.coupon, subtotalCents, deliveryCents);
  }
  return {
    lines,
    subtotalCents,
    deliveryCents,
    discountCents,
    totalCents: Math.max(0, subtotalCents + deliveryCents - discountCents),
    zone,
  };
}
