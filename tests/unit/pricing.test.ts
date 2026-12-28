import { describe, expect, it } from "vitest";
import {
  type CouponRule,
  PricingError,
  couponDiscount,
  couponProblem,
  priceLine,
  quote,
  startingPrice,
} from "@/domain/pricing";
import { type Category, type CartLine, type Product, type StoreContent, storeInput } from "@/domain/types";

const NOW = new Date("2026-06-10T15:00:00Z");

const option = (id: string, priceCents = 0, available = true) => ({ id, name: `Opção ${id}`, priceCents, available });
const group = (id: string, options: ReturnType<typeof option>[], min = 0, max = 1) => ({
  id,
  name: `Grupo ${id}`,
  min,
  max,
  options,
});

function product(over: Partial<Product> = {}): Product {
  return {
    id: "p1",
    name: "Burger",
    description: "",
    priceCents: 2000,
    promoPriceCents: null,
    imageUrl: "",
    available: true,
    featured: false,
    position: 0,
    tags: [],
    optionGroups: [],
    categoryId: "c1",
    ...over,
  };
}

const category = (over: Partial<Category> = {}): Category => ({ id: "c1", name: "Lanches", position: 0, visible: true, ...over });

const line = (over: Partial<CartLine> = {}): CartLine => ({ productId: "p1", quantity: 1, optionIds: [], note: "", ...over });

function content(over: { products?: Product[]; categories?: Category[]; zones?: unknown[]; fulfillment?: object } = {}) {
  const parsed = storeInput.parse({
    name: "Loja Teste",
    fulfillment: {
      zones: over.zones ?? [{ id: "centro", name: "Centro", feeCents: 500, minOrderCents: 0, etaMinutes: 45 }],
      ...(over.fulfillment ?? {}),
    },
  });
  return {
    store: { ...parsed, id: "s1", slug: "loja-teste" },
    products: over.products ?? [product()],
    categories: over.categories ?? [category()],
  } as Pick<StoreContent, "store" | "products" | "categories">;
}

const coupon = (over: Partial<CouponRule> = {}): CouponRule => ({
  kind: "valor",
  value: 500,
  minOrderCents: 0,
  maxUses: null,
  expiresAt: null,
  active: true,
  uses: 0,
  ...over,
});

describe("priceLine", () => {
  const burger = product({
    optionGroups: [
      group("ponto", [option("mal", 0), option("bem", 0)], 1, 1),
      group("extras", [option("bacon", 300), option("queijo", 200), option("ovo", 150)], 0, 2),
    ],
  });

  it("sums base price, chosen options and quantity", () => {
    const priced = priceLine(burger, line({ quantity: 3, optionIds: ["bem", "bacon"] }));
    expect(priced.unitCents).toBe(2300);
    expect(priced.totalCents).toBe(6900);
    expect(priced.options.map((o) => o.name)).toEqual(["Opção bem", "Opção bacon"]);
  });

  it("rejects a missing required group", () => {
    expect(() => priceLine(burger, line({ optionIds: ["bacon"] }))).toThrow(PricingError);
    expect(() => priceLine(burger, line({ optionIds: ["bacon"] }))).toThrow(/Revise "Grupo ponto"/);
  });

  it("rejects too many choices in a group", () => {
    expect(() => priceLine(burger, line({ optionIds: ["bem", "mal"] }))).toThrow(/Revise "Grupo ponto"/);
    expect(() => priceLine(burger, line({ optionIds: ["bem", "bacon", "queijo", "ovo"] }))).toThrow(/Revise "Grupo extras"/);
  });

  it("rejects too few choices in a group", () => {
    const pizza = product({ optionGroups: [group("borda", [option("a"), option("b")], 2, 2)] });
    expect(() => priceLine(pizza, line({ optionIds: ["a"] }))).toThrow(/Revise "Grupo borda"/);
  });

  it("rejects an unavailable product", () => {
    expect(() => priceLine(product({ available: false }), line())).toThrow(/indisponível/);
  });

  it("rejects an unavailable option", () => {
    const withOut = product({ optionGroups: [group("extras", [option("bacon", 300, false)])] });
    expect(() => priceLine(withOut, line({ optionIds: ["bacon"] }))).toThrow(/Uma opção de Burger está indisponível/);
  });

  it("rejects an unknown option id", () => {
    expect(() => priceLine(burger, line({ optionIds: ["bem", "inventada"] }))).toThrow(/mudou/);
  });

  it("rejects a repeated option id", () => {
    expect(() => priceLine(burger, line({ optionIds: ["bem", "bem"] }))).toThrow("Opção repetida");
  });

  it("uses the promo price as base when present", () => {
    const promo = product({ priceCents: 2000, promoPriceCents: 1500 });
    expect(priceLine(promo, line()).unitCents).toBe(1500);
  });

  it("startingPrice counts only the cheapest available options of required groups", () => {
    const p = product({
      priceCents: 2000,
      optionGroups: [
        group("ponto", [option("a", 500), option("b", 300), option("c", 100, false)], 1, 1),
        group("extras", [option("x", 999)], 0, 1),
        group("borda", [option("d", 400), option("e", 250)], 2, 2),
      ],
    });
    expect(startingPrice(p)).toBe(2000 + 300 + 250 + 400);
  });

  it("startingPrice uses the promo price", () => {
    expect(startingPrice(product({ priceCents: 2000, promoPriceCents: 1500 }))).toBe(1500);
  });
});

describe("quote: cardapio, modo e zona", () => {
  it("ignores products from a hidden category", () => {
    const c = content({ categories: [category({ visible: false })] });
    expect(() => quote(c, { lines: [line()], mode: "retirada" }, NOW)).toThrow(/saiu do cardápio/);
  });

  it("adds the zone fee on delivery", () => {
    const q = quote(content(), { lines: [line()], mode: "entrega", zoneId: "centro" }, NOW);
    expect(q.deliveryCents).toBe(500);
    expect(q.totalCents).toBe(2500);
    expect(q.zone?.name).toBe("Centro");
  });

  it("rejects an unknown zone", () => {
    expect(() => quote(content(), { lines: [line()], mode: "entrega", zoneId: "bairro-inexistente" }, NOW)).toThrow(
      /não entrega neste bairro/,
    );
  });

  it("rejects a disabled mode", () => {
    const off = content({ fulfillment: { delivery: false } });
    expect(() => quote(off, { lines: [line()], mode: "entrega", zoneId: "centro" }, NOW)).toThrow(/não está disponível/);
    expect(() => quote(content(), { lines: [line()], mode: "mesa" }, NOW)).toThrow(/não está disponível/);
  });
});

describe("couponDiscount e couponProblem", () => {
  it("percentual discounts the subtotal", () => {
    expect(couponDiscount(coupon({ kind: "percentual", value: 10 }), 2000, 500)).toBe(200);
  });

  it("percentual rounds down to whole cents", () => {
    expect(couponDiscount(coupon({ kind: "percentual", value: 15 }), 1001, 0)).toBe(150);
    expect(couponDiscount(coupon({ kind: "percentual", value: 33 }), 100, 0)).toBe(33);
  });

  it("valor discounts a fixed amount", () => {
    expect(couponDiscount(coupon({ kind: "valor", value: 500 }), 2000, 0)).toBe(500);
  });

  it("valor never discounts more than the subtotal", () => {
    expect(couponDiscount(coupon({ kind: "valor", value: 9999 }), 2000, 500)).toBe(2000);
  });

  it("percentual 100 never discounts more than the subtotal", () => {
    expect(couponDiscount(coupon({ kind: "percentual", value: 100 }), 2000, 500)).toBe(2000);
  });

  it("frete discounts exactly the delivery fee", () => {
    expect(couponDiscount(coupon({ kind: "frete", value: 0 }), 2000, 500)).toBe(500);
  });

  it("flags an expired coupon, including one that expires right now", () => {
    expect(couponProblem(coupon({ expiresAt: new Date("2026-06-09T00:00:00Z") }), 2000, NOW)).toBe("Cupom vencido");
    expect(couponProblem(coupon({ expiresAt: NOW }), 2000, NOW)).toBe("Cupom vencido");
    expect(couponProblem(coupon({ expiresAt: new Date("2026-06-11T00:00:00Z") }), 2000, NOW)).toBeNull();
  });

  it("flags an exhausted coupon", () => {
    expect(couponProblem(coupon({ maxUses: 5, uses: 5 }), 2000, NOW)).toBe("Cupom esgotado");
    expect(couponProblem(coupon({ maxUses: 5, uses: 4 }), 2000, NOW)).toBeNull();
  });

  it("flags an inactive coupon", () => {
    expect(couponProblem(coupon({ active: false }), 2000, NOW)).toBe("Cupom inativo");
  });

  it("flags a subtotal below the coupon minimum", () => {
    expect(couponProblem(coupon({ minOrderCents: 3000 }), 2999, NOW)).toMatch(/mínimo/);
    expect(couponProblem(coupon({ minOrderCents: 3000 }), 3000, NOW)).toBeNull();
  });
});

describe("quote com cupom", () => {
  it("applies a frete coupon to the zone fee", () => {
    const q = quote(content(), { lines: [line()], mode: "entrega", zoneId: "centro", coupon: coupon({ kind: "frete" }) }, NOW);
    expect(q.discountCents).toBe(500);
    expect(q.totalCents).toBe(2000);
  });

  it("keeps the total at zero or more when the discount covers everything", () => {
    const q = quote(content(), { lines: [line()], mode: "retirada", coupon: coupon({ kind: "valor", value: 99999 }) }, NOW);
    expect(q.discountCents).toBe(2000);
    expect(q.totalCents).toBe(0);
  });

  it("throws the coupon reason through PricingError", () => {
    expect(() => quote(content(), { lines: [line()], mode: "retirada", coupon: coupon({ active: false }) }, NOW)).toThrow(
      PricingError,
    );
  });
});
