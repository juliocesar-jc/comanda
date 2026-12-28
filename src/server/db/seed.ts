import { count } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { type CouponRule, quote } from "@/domain/pricing";
import {
  type CartLine,
  type FulfillmentMode,
  type OrderStatus,
  type StoreContent,
  paymentMethods,
} from "@/domain/types";
import { demoStores } from "../content/demo";
import type { Db } from "./index";
import * as tables from "./schema";

/** Demo data for a fresh embedded database. Runs once: it does nothing when any store exists. */

export const DEMO_PASSWORD = "comanda-demo";
export const DEMO_LOGINS: Readonly<Record<string, string>> = {
  "brasa-burger": "demo@comanda.test",
  "forno-da-vila": "forno@comanda.test",
  "tigela-clara": "tigela@comanda.test",
};
export const DEMO_OPERATOR_EMAIL: string = "operacao@comanda.test";

type OrderRow = typeof tables.order.$inferInsert;
type Draft = Omit<OrderRow, "id" | "tenantId" | "number" | "token" | "idempotencyKey">;

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/* Deterministic PRNG (mulberry32): the same data on every fresh seed. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Rand = () => number;
const pick = <T,>(r: Rand, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)] as T;
const hashSlug = (slug: string) => [...slug].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

function weighted(r: Rand, table: readonly (readonly [number, number])[]): number {
  const total = table.reduce((sum, [, w]) => sum + w, 0);
  let x = r() * total;
  for (const [value, weight] of table) {
    x -= weight;
    if (x < 0) return value;
  }
  return table[table.length - 1]?.[0] ?? 0;
}

/** Brazilian local hour -> weight. Dinner peak around 19h to 21h. */
const HOURS: [number, number][] = [
  [11, 0.6], [12, 1], [13, 0.8], [17, 0.6], [18, 1.2], [19, 1.8],
  [20, 2.2], [21, 2.0], [22, 1.4], [23, 0.7], [0, 0.3],
];

const FIRST = ["Ana", "Bruno", "Camila", "Diego", "Eduarda", "Felipe", "Gabriela", "Henrique", "Isabela", "João", "Larissa", "Mateus", "Natália", "Otávio", "Patrícia", "Rafael", "Sofia", "Thiago", "Vitória", "Yuri", "Beatriz", "Caio", "Helena", "Lucas", "Marina", "Pedro", "Renata", "Samuel", "Talita", "Victor"];
const LAST = ["Souza", "Oliveira", "Pereira", "Costa", "Almeida", "Ferreira", "Ribeiro", "Carvalho", "Lima", "Gomes", "Rocha", "Mendes", "Barbosa", "Dias", "Nunes", "Cardoso", "Teixeira", "Moreira"];
const STREETS = ["Rua das Flores", "Avenida Exemplo", "Rua dos Girassóis", "Alameda Modelo", "Rua da Praia", "Travessa Fictícia", "Rua Jacarandá", "Rua Ipê"];

const COUPONS = [
  { code: "BEMVINDO", kind: "percentual", value: 10, minOrderCents: 0 },
  { code: "FRETEGRATIS", kind: "frete", value: 0, minOrderCents: 6000 },
  { code: "MENOS15", kind: "valor", value: 1500, minOrderCents: 8000 },
] as const;

const DDD: Record<string, string> = { "brasa-burger": "14", "forno-da-vila": "11", "tigela-clara": "48" };

function modeFor(r: Rand): FulfillmentMode {
  const x = r();
  return x < 0.6 ? "entrega" : x < 0.85 ? "retirada" : "mesa";
}

function digits(r: Rand, n: number): string {
  let out = "";
  for (let i = 0; i < n; i++) out += Math.floor(r() * 10);
  return out;
}

type Spec = { status: OrderStatus; when: Date; mode: FulfillmentMode; coupon: (typeof COUPONS)[number] | null };

/** One order priced by the real quote(), so totals always follow the domain rules. */
function draftOrder(r: Rand, content: StoreContent, ddd: string, spec: Spec): Draft | null {
  const { store, products } = content;
  const available = products.filter((p) => p.available);
  const zone = spec.mode === "entrega" ? pick(r, store.fulfillment.zones) : null;

  const lines: CartLine[] = [];
  const itemCount = 1 + Math.floor(r() * 3);
  for (let i = 0; i < itemCount; i++) {
    const product = pick(r, available);
    const optionIds: string[] = [];
    for (const group of product.optionGroups) {
      const choices = group.options.filter((o) => o.available);
      const cap = Math.min(group.max, 2, choices.length);
      const k = cap < group.min ? group.min : group.min + Math.floor(r() * (cap - group.min + 1));
      const chosen = [...choices].sort(() => r() - 0.5).slice(0, k);
      optionIds.push(...chosen.map((o) => o.id));
    }
    lines.push({ productId: product.id, quantity: r() < 0.25 ? 2 : 1, optionIds, note: "" });
  }

  const rule: CouponRule | null = spec.coupon
    ? {
        kind: spec.coupon.kind,
        value: spec.coupon.value,
        minOrderCents: spec.coupon.minOrderCents,
        maxUses: null,
        expiresAt: null,
        active: true,
        uses: 0,
      }
    : null;
  const zoneId = zone?.id;
  let q: ReturnType<typeof quote>;
  let couponCode: string | null = null;
  try {
    q = quote(content, { lines, mode: spec.mode, zoneId, coupon: rule }, spec.when);
    couponCode = spec.coupon?.code ?? null;
  } catch {
    // Coupon minimum not met for this basket: the order goes through without it.
    q = quote(content, { lines, mode: spec.mode, zoneId, coupon: null }, spec.when);
  }

  const payment = pick(r, paymentMethods);
  return {
    createdAt: spec.when,
    status: spec.status,
    mode: spec.mode,
    userId: null,
    customerName: `${pick(r, FIRST)} ${pick(r, LAST)[0]}.`,
    // Obviously fake: the panel links these numbers to WhatsApp.
    customerPhone: `${ddd}900000${digits(r, 3)}`,
    zoneName: zone?.name ?? null,
    address: zone ? `${pick(r, STREETS)}, ${10 + Math.floor(r() * 900)}` : "",
    addressComplement: "",
    tableNumber: spec.mode === "mesa" ? 1 + Math.floor(r() * 12) : null,
    payment,
    changeForCents: payment === "dinheiro" ? Math.ceil((q.totalCents + 1) / 5000) * 5000 : null,
    lines: q.lines,
    subtotalCents: q.subtotalCents,
    deliveryCents: q.deliveryCents,
    discountCents: q.discountCents,
    totalCents: q.totalCents,
    couponCode,
    etaMinutes: zone ? zone.etaMinutes : store.fulfillment.pickupEtaMinutes,
    note: "",
  };
}

/** Past orders over 45 days with a dinner peak, plus optional open orders from the last 40 minutes. */
function planOrders(
  content: StoreContent,
  now: Date,
  past: number,
  open: [OrderStatus, number][],
): { when: Date; draft: Draft }[] {
  const slug = content.store.slug;
  const ddd = DDD[slug] ?? "11";
  const r = rng(hashSlug(slug));
  const brt = new Date(now.getTime() - 3 * HOUR);
  const y = brt.getUTCFullYear();
  const m = brt.getUTCMonth();
  const d0 = brt.getUTCDate();

  const rows: { when: Date; draft: Draft }[] = [];
  let guard = 0;
  while (rows.length < past && guard++ < past * 50) {
    const daysAgo = Math.floor(r() * 45);
    const hour = weighted(r, HOURS);
    // Brazil has no DST since 2019: UTC-3 is a fixed offset.
    const when = new Date(
      Date.UTC(y, m, d0 - daysAgo, hour + 3, Math.floor(r() * 60), Math.floor(r() * 60)),
    );
    if (when.getTime() > now.getTime() - 2 * HOUR) continue;
    const status: OrderStatus = r() < 0.05 ? "cancelado" : "concluido";
    const coupon = r() < 0.12 ? pick(r, COUPONS) : null;
    const draft = draftOrder(r, content, ddd, { status, when, mode: modeFor(r), coupon });
    if (draft) rows.push({ when, draft });
  }

  for (const [status, minutesAgo] of open) {
    const when = new Date(now.getTime() - minutesAgo * MIN);
    const mode = status === "em_entrega" ? "entrega" : modeFor(r);
    const draft = draftOrder(r, content, ddd, { status, when, mode, coupon: null });
    if (draft) rows.push({ when, draft });
  }

  return rows.sort((a, b) => a.when.getTime() - b.when.getTime());
}

const OPEN_BRASA: [OrderStatus, number][] = [
  ["novo", 5],
  ["preparando", 12],
  ["pronto", 19],
  ["em_entrega", 26],
  ["novo", 38],
];

const PLAN: { content: StoreContent; past: number; open: [OrderStatus, number][]; plan: "ativa" | "teste" }[] = [
  { content: demoStores[0]!, past: 140, open: OPEN_BRASA, plan: "ativa" },
  { content: demoStores[1]!, past: 25, open: [], plan: "teste" },
  { content: demoStores[2]!, past: 25, open: [], plan: "teste" },
];

export async function seedDemo(db: Db): Promise<void> {
  const [existing] = await db.select({ n: count() }).from(tables.tenant);
  if (Number(existing?.n ?? 0) > 0) return;

  const now = new Date();
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  const owners = PLAN.map(({ content }) => ({
    id: crypto.randomUUID(),
    name: `Demo ${content.store.name}`,
    email: DEMO_LOGINS[content.store.slug] ?? "",
  }));
  if (!process.env.VERCEL) {
    owners.push({ id: crypto.randomUUID(), name: "Operação Comanda", email: DEMO_OPERATOR_EMAIL });
  }

  await db.transaction(async (tx) => {
    const [again] = await tx.select({ n: count() }).from(tables.tenant);
    if (Number(again?.n ?? 0) > 0) return;

    await tx.insert(tables.user).values(
      owners.map((o) => ({
        id: o.id,
        name: o.name,
        email: o.email,
        emailVerified: true,
        role: o.email === DEMO_OPERATOR_EMAIL ? ("admin" as const) : ("usuario" as const),
      })),
    );
    await tx.insert(tables.account).values(
      owners.map((o) => ({
        id: crypto.randomUUID(),
        accountId: o.id,
        providerId: "credential",
        userId: o.id,
        password: passwordHash,
      })),
    );

    for (const [index, { content, past, open, plan }] of PLAN.entries()) {
      const owner = owners[index];
      if (!owner) throw new Error("Dono demo ausente");
      const planned = planOrders(content, now, past, open);
      const tenantId = crypto.randomUUID();

      await tx.insert(tables.tenant).values({
        id: tenantId,
        slug: content.store.slug,
        name: content.store.name,
        ownerId: owner.id,
        plan: "completo",
        status: plan,
        trialEndsAt: new Date(now.getTime() + 14 * DAY),
        lastOrderNumber: planned.length,
        createdAt: new Date(now.getTime() - 46 * DAY),
      });

      if (content.store.slug === "brasa-burger") {
        const uses = (code: string) =>
          planned.filter((x) => x.draft.couponCode === code && x.draft.status !== "cancelado").length;
        await tx.insert(tables.coupon).values(
          COUPONS.map((c) => ({
            tenantId,
            code: c.code,
            kind: c.kind,
            value: c.value,
            minOrderCents: c.minOrderCents,
            maxUses: null,
            uses: uses(c.code),
            expiresAt: null,
            active: true,
          })),
        );
      }

      const orders: OrderRow[] = planned.map(({ draft }, i) => ({
        ...draft,
        tenantId,
        number: i + 1,
        token: crypto.randomUUID().replaceAll("-", ""),
        idempotencyKey: crypto.randomUUID(),
      }));
      for (let i = 0; i < orders.length; i += 100) {
        await tx.insert(tables.order).values(orders.slice(i, i + 100));
      }
    }
  });
}
