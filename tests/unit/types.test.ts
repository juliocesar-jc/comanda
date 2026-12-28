import { describe, expect, it } from "vitest";
import {
  checkoutSchema,
  couponInput,
  imageUrl,
  productInput,
  slugSchema,
  storeInput,
} from "@/domain/types";

const UUID = "123e4567-e89b-42d3-a456-426614174000";
const base = {
  storeSlug: "loja-teste",
  idempotencyKey: UUID,
  lines: [{ productId: "p1", quantity: 1 }],
  customerName: "Ana",
  customerPhone: "(11) 98765-4321",
  payment: "pix",
};
const issuePaths = (result: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) =>
  result.success ? [] : result.error!.issues.map((i) => i.path.join("."));

describe("checkoutSchema por modo", () => {
  it("accepts pickup without address or zone", () => {
    expect(checkoutSchema.safeParse({ ...base, mode: "retirada" }).success).toBe(true);
  });

  it("requires a zone for delivery", () => {
    expect(issuePaths(checkoutSchema.safeParse({ ...base, mode: "entrega", address: "Rua A, 10" }))).toContain("zoneId");
  });

  it("requires a street and number of at least 5 characters for delivery", () => {
    const delivery = { ...base, mode: "entrega", zoneId: "centro" };
    expect(issuePaths(checkoutSchema.safeParse({ ...delivery, address: "Rua" }))).toContain("address");
    expect(checkoutSchema.safeParse({ ...delivery, address: "Rua A, 10" }).success).toBe(true);
  });

  it("requires a table for dine-in, and table 0 is invalid", () => {
    expect(issuePaths(checkoutSchema.safeParse({ ...base, mode: "mesa" }))).toContain("table");
    expect(checkoutSchema.safeParse({ ...base, mode: "mesa", table: 0 }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, mode: "mesa", table: 4 }).success).toBe(true);
  });

  it("does not ask for an address on dine-in", () => {
    expect(checkoutSchema.safeParse({ ...base, mode: "mesa", table: 4, address: "" }).success).toBe(true);
  });

  it("requires an idempotency key that is a UUID", () => {
    expect(checkoutSchema.safeParse({ ...base, mode: "retirada", idempotencyKey: "abc" }).success).toBe(false);
  });

  it("rejects an empty cart", () => {
    expect(checkoutSchema.safeParse({ ...base, mode: "retirada", lines: [] }).success).toBe(false);
  });
});

describe("checkoutSchema telefone e cupom", () => {
  it.each([
    ["(11) 98765-4321", "11987654321"],
    ["11 9876-5432", "1198765432"],
  ])("normalises %j to digits", (input, digits) => {
    const parsed = checkoutSchema.parse({ ...base, mode: "retirada", customerPhone: input });
    expect(parsed.customerPhone).toBe(digits);
  });

  it("rejects a phone without a valid DDD length", () => {
    expect(checkoutSchema.safeParse({ ...base, mode: "retirada", customerPhone: "123" }).success).toBe(false);
  });

  it("uppercases the coupon code", () => {
    expect(checkoutSchema.parse({ ...base, mode: "retirada", couponCode: " promo10 " }).couponCode).toBe("PROMO10");
  });
});

describe("imageUrl", () => {
  it.each([
    "javascript:alert(1)",
    "data:image/svg+xml;base64,PHN2Zz4=",
    "http://exemplo.com/foto.jpg",
    "//exemplo.com/foto.jpg",
  ])("rejects %j", (url) => {
    expect(imageUrl.safeParse(url).success).toBe(false);
  });

  it.each(["https://exemplo.com/foto.jpg", "/uploads/foto.png", ""])("accepts %j", (url) => {
    expect(imageUrl.safeParse(url).success).toBe(true);
  });
});

describe("productInput", () => {
  const product = { name: "Burger", priceCents: 2000, categoryId: "c1" };

  it("accepts a promo price below the price", () => {
    expect(productInput.safeParse({ ...product, promoPriceCents: 1500 }).success).toBe(true);
  });

  it("rejects a promo price equal to or above the price", () => {
    const equal = productInput.safeParse({ ...product, promoPriceCents: 2000 });
    expect(equal.success).toBe(false);
    expect(issuePaths(equal)).toContain("promoPriceCents");
    expect(productInput.safeParse({ ...product, promoPriceCents: 2500 }).success).toBe(false);
  });

  it("accepts no promo price", () => {
    expect(productInput.parse({ ...product, promoPriceCents: null }).promoPriceCents).toBeNull();
  });

  it("rejects a javascript image", () => {
    expect(productInput.safeParse({ ...product, imageUrl: "javascript:alert(1)" }).success).toBe(false);
  });
});

describe("storeInput", () => {
  it("fills every default when only the name is given", () => {
    expect(storeInput.parse({ name: "Loja" })).toEqual({
      name: "Loja",
      tagline: "",
      about: "",
      segment: "",
      logoUrl: "",
      coverUrl: "",
      live: false,
      theme: {
        accent: "#C8371B",
        background: "#FBF7F0",
        ink: "#1F1712",
        font: "editorial",
        radius: "suave",
        menuLayout: "lista",
      },
      contact: { phone: "", whatsapp: "", instagram: "", street: "", neighborhood: "", city: "", state: "" },
      hours: { timezone: "America/Sao_Paulo", paused: false, windows: [] },
      fulfillment: {
        delivery: true,
        pickup: true,
        pickupEtaMinutes: 25,
        dineIn: false,
        tables: 0,
        zones: [],
        payments: ["pix", "dinheiro", "credito", "debito"],
        pixKey: "",
      },
      sections: [
        { kind: "banners", enabled: true, title: "" },
        { kind: "destaques", enabled: true, title: "Os mais pedidos" },
        { kind: "cardapio", enabled: true, title: "Cardápio" },
        { kind: "sobre", enabled: true, title: "Sobre a casa" },
        { kind: "horarios", enabled: true, title: "Horários" },
      ],
    });
  });

  it("rejects a one-letter name", () => {
    expect(storeInput.safeParse({ name: "L" }).success).toBe(false);
  });
});

describe("slugSchema", () => {
  it.each(["abc", "loja-do-ze", "a1b2c3", "a".repeat(40)])("accepts %j", (slug) => {
    expect(slugSchema.safeParse(slug).success).toBe(true);
  });

  it.each(["ab", "Loja", "a--b", "-abc", "abc-", "a".repeat(41), "../etc", "a/b", "acai ção"])("rejects %j", (slug) => {
    expect(slugSchema.safeParse(slug).success).toBe(false);
  });
});

describe("couponInput", () => {
  const coupon = { code: "promo10", kind: "percentual", value: 10 };

  it("uppercases the code", () => {
    expect(couponInput.parse(coupon).code).toBe("PROMO10");
  });

  it("keeps percent between 1 and 100", () => {
    expect(couponInput.safeParse({ ...coupon, value: 0 }).success).toBe(false);
    expect(couponInput.safeParse({ ...coupon, value: 101 }).success).toBe(false);
    expect(couponInput.safeParse({ ...coupon, value: 100 }).success).toBe(true);
  });
});
