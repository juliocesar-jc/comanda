import { z } from "zod";

/**
 * Shared contract between storefront, merchant panel and server.
 * All money is an integer number of cents (BRL).
 */

export const cents = z.number().int().min(0).max(10_000_000);
export const slugSchema = z
  .string()
  .min(3)
  .max(40)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use letras minúsculas, números e hífens");
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida");
/** Only https images or files shipped in /public: never javascript: or data: URLs. */
export const imageUrl = z
  .string()
  .max(600)
  .refine((v) => v === "" || v.startsWith("https://") || /^\/(?!\/)/.test(v), "Use uma URL https");
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Horário inválido");

export const themeSchema = z.object({
  accent: hexColor.default("#D9401F"),
  background: hexColor.default("#FBF7F0"),
  ink: hexColor.default("#1F1712"),
  font: z.enum(["editorial", "moderna", "classica"]).default("editorial"),
  radius: z.enum(["reto", "suave", "redondo"]).default("suave"),
  menuLayout: z.enum(["lista", "grade", "destaque"]).default("lista"),
});
export type Theme = z.infer<typeof themeSchema>;

export const contactSchema = z.object({
  phone: z.string().max(20).default(""),
  whatsapp: z.string().max(20).default(""),
  instagram: z.string().max(60).default(""),
  street: z.string().max(160).default(""),
  neighborhood: z.string().max(80).default(""),
  city: z.string().max(80).default(""),
  state: z.string().max(2).default(""),
});
export type Contact = z.infer<typeof contactSchema>;

/** weekday: 0 = Sunday. A window whose close <= open runs past midnight. */
export const hoursSchema = z.object({
  timezone: z.string().default("America/Sao_Paulo"),
  paused: z.boolean().default(false),
  windows: z
    .array(z.object({ weekday: z.number().int().min(0).max(6), open: time, close: time }))
    .max(28)
    .default([]),
});
export type Hours = z.infer<typeof hoursSchema>;

export const zoneSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().min(1).max(80),
  feeCents: cents,
  minOrderCents: cents.default(0),
  etaMinutes: z.number().int().min(5).max(240).default(45),
});
export type Zone = z.infer<typeof zoneSchema>;

export const paymentMethods = ["pix", "dinheiro", "credito", "debito"] as const;
export type PaymentMethod = (typeof paymentMethods)[number];

export const fulfillmentSchema = z.object({
  delivery: z.boolean().default(true),
  pickup: z.boolean().default(true),
  pickupEtaMinutes: z.number().int().min(5).max(240).default(25),
  dineIn: z.boolean().default(false),
  tables: z.number().int().min(0).max(200).default(0),
  zones: z.array(zoneSchema).max(100).default([]),
  payments: z.array(z.enum(paymentMethods)).min(1).default(["pix", "dinheiro", "credito", "debito"]),
  pixKey: z.string().max(120).default(""),
});
export type Fulfillment = z.infer<typeof fulfillmentSchema>;

export const sectionKinds = ["banners", "destaques", "cardapio", "sobre", "horarios"] as const;
export type SectionKind = (typeof sectionKinds)[number];
export const sectionSchema = z.object({
  kind: z.enum(sectionKinds),
  enabled: z.boolean().default(true),
  title: z.string().max(80).default(""),
});
export type Section = z.infer<typeof sectionSchema>;

export const optionSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().min(1).max(80),
  priceCents: cents.default(0),
  available: z.boolean().default(true),
});
export const optionGroupSchema = z
  .object({
    id: z.string().min(1).max(40),
    name: z.string().min(1).max(80),
    min: z.number().int().min(0).max(20).default(0),
    max: z.number().int().min(1).max(20).default(1),
    options: z.array(optionSchema).min(1).max(40),
  })
  .refine((g) => g.min <= g.max, "O mínimo não pode passar do máximo");
export type OptionGroup = z.infer<typeof optionGroupSchema>;

export const productInput = z
  .object({
    name: z.string().trim().min(1).max(100),
    description: z.string().max(500).default(""),
    priceCents: cents,
    promoPriceCents: cents.nullable().default(null),
    imageUrl: imageUrl.default(""),
    available: z.boolean().default(true),
    featured: z.boolean().default(false),
    position: z.number().int().min(0).default(0),
    tags: z.array(z.string().max(24)).max(6).default([]),
    optionGroups: z.array(optionGroupSchema).max(12).default([]),
    categoryId: z.string().min(1),
  })
  .refine((p) => p.promoPriceCents === null || p.promoPriceCents < p.priceCents, {
    message: "O preço promocional deve ser menor que o preço",
    path: ["promoPriceCents"],
  });
export type ProductInput = z.infer<typeof productInput>;
export type Product = ProductInput & { id: string };

export const categoryInput = z.object({
  name: z.string().trim().min(1).max(60),
  position: z.number().int().min(0).default(0),
  visible: z.boolean().default(true),
});
export type CategoryInput = z.infer<typeof categoryInput>;
export type Category = CategoryInput & { id: string };

export const bannerInput = z.object({
  title: z.string().trim().min(1).max(80),
  subtitle: z.string().max(140).default(""),
  imageUrl: imageUrl.default(""),
  position: z.number().int().min(0).default(0),
  active: z.boolean().default(true),
});
export type BannerInput = z.infer<typeof bannerInput>;
export type Banner = BannerInput & { id: string };

export const storeInput = z.object({
  name: z.string().trim().min(2).max(60),
  tagline: z.string().max(120).default(""),
  about: z.string().max(1000).default(""),
  segment: z.string().max(40).default(""),
  logoUrl: imageUrl.default(""),
  coverUrl: imageUrl.default(""),
  live: z.boolean().default(false),
  theme: themeSchema.prefault({}),
  contact: contactSchema.prefault({}),
  hours: hoursSchema.prefault({}),
  fulfillment: fulfillmentSchema.prefault({}),
  sections: z.array(sectionSchema).max(10).default([
    { kind: "banners", enabled: true, title: "" },
    { kind: "destaques", enabled: true, title: "Os mais pedidos" },
    { kind: "cardapio", enabled: true, title: "Cardápio" },
    { kind: "sobre", enabled: true, title: "Sobre a casa" },
    { kind: "horarios", enabled: true, title: "Horários" },
  ]),
});
export type StoreInput = z.infer<typeof storeInput>;
export type Store = StoreInput & { id: string; slug: string };

/** Everything a storefront needs, fetched and cached as one unit. */
export type StoreContent = {
  store: Store;
  categories: Category[];
  products: Product[];
  banners: Banner[];
};

export const cartLineSchema = z.object({
  productId: z.string().min(1).max(60),
  quantity: z.number().int().min(1).max(50),
  optionIds: z.array(z.string().max(40)).max(60).default([]),
  note: z.string().max(200).default(""),
});
export type CartLine = z.infer<typeof cartLineSchema>;

export const fulfillmentModes = ["entrega", "retirada", "mesa"] as const;
export type FulfillmentMode = (typeof fulfillmentModes)[number];

export const checkoutSchema = z
  .object({
    storeSlug: slugSchema,
    /** Generated once per checkout attempt, so a retried submit cannot duplicate the order. */
    idempotencyKey: z.uuid(),
    lines: z.array(cartLineSchema).min(1, "Seu carrinho está vazio").max(60),
    mode: z.enum(fulfillmentModes),
    customerName: z.string().trim().min(2, "Informe seu nome").max(80),
    customerPhone: z
      .string()
      .transform((v) => v.replace(/\D/g, ""))
      .pipe(z.string().regex(/^\d{10,11}$/, "Informe um telefone com DDD")),
    zoneId: z.string().max(40).optional(),
    address: z.string().trim().max(200).default(""),
    addressComplement: z.string().trim().max(100).default(""),
    table: z.number().int().min(1).max(200).optional(),
    payment: z.enum(paymentMethods),
    changeForCents: cents.optional(),
    couponCode: z.string().trim().toUpperCase().max(24).optional(),
    note: z.string().max(300).default(""),
  })
  .superRefine((v, ctx) => {
    if (v.mode === "entrega" && !v.zoneId)
      ctx.addIssue({ code: "custom", path: ["zoneId"], message: "Escolha o bairro" });
    if (v.mode === "entrega" && v.address.length < 5)
      ctx.addIssue({ code: "custom", path: ["address"], message: "Informe rua e número" });
    if (v.mode === "mesa" && !v.table)
      ctx.addIssue({ code: "custom", path: ["table"], message: "Informe a mesa" });
  });
export type CheckoutInput = z.input<typeof checkoutSchema>;

export const orderStatuses = [
  "novo",
  "preparando",
  "pronto",
  "em_entrega",
  "concluido",
  "cancelado",
] as const;
export type OrderStatus = (typeof orderStatuses)[number];

export const couponInput = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{3,24}$/, "Use de 3 a 24 letras ou números"),
    kind: z.enum(["percentual", "valor", "frete"]),
    /** Percent (1-100) for percentual, cents for valor, ignored for frete. */
    value: z.number().int().min(0).max(1_000_000),
    minOrderCents: cents.default(0),
    maxUses: z.number().int().min(1).nullable().default(null),
    expiresAt: z.coerce.date().nullable().default(null),
    active: z.boolean().default(true),
  })
  .refine((c) => c.kind !== "percentual" || (c.value >= 1 && c.value <= 100), {
    message: "O percentual deve ficar entre 1 e 100",
    path: ["value"],
  });
export type CouponInput = z.infer<typeof couponInput>;

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string; fields?: Record<string, string> };
