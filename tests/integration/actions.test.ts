import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { type CheckoutInput, type StoreContent, productInput, storeInput } from "@/domain/types";

vi.hoisted(() => {
  process.env.COMANDA_DB = "memory";
  delete process.env.DATABASE_URL;
});

const state = vi.hoisted(() => ({
  user: null as null | { id: string; role: string },
  stores: new Map<string, unknown>(),
  writes: [] as string[],
}));

vi.mock("next/cache", () => ({ updateTag: vi.fn(), refresh: vi.fn() }));
vi.mock("@/server/content", () => ({
  storeTag: (s: string) => s,
  getStoreContent: async (slug: string) => state.stores.get(slug) ?? null,
  content: {
    getStore: async (slug: string) => state.stores.get(slug) ?? null,
    saveProduct: async (slug: string, id: string) => (state.writes.push(`${slug}:${id}`), { id }),
    updateStore: async (slug: string) => void state.writes.push(`store:${slug}`),
    deleteProduct: async (slug: string, id: string) => void state.writes.push(`del:${slug}:${id}`),
  },
}));
vi.mock("@/server/auth", async () => {
  const { getDb } = await import("@/server/db");
  const { tenant } = await import("@/server/db/schema");
  return {
    currentUser: async () => state.user,
    currentTenant: async () => {
      if (!state.user) return null;
      const db = await getDb();
      return (await db.select().from(tenant).where(eq(tenant.ownerId, state.user.id)))[0] ?? null;
    },
    tenantAccess: (t: { status: string; trialEndsAt: Date }, now = new Date()) => ({
      canSell: t.status === "ativa" || (t.status === "teste" && t.trialEndsAt > now),
    }),
  };
});

const { getDb } = await import("@/server/db");
const { coupon, order, tenant, user } = await import("@/server/db/schema");
const { checkCoupon, placeOrder, setOrderStatus } = await import("@/server/actions/orders");
const { deleteCoupon, deleteProduct, saveCoupon, saveProduct, saveStore, setSubscription } = await import("@/server/actions/store");

const always = Array.from({ length: 7 }, (_, weekday) => ({ weekday, open: "00:00", close: "00:00" }));
function makeStore(slug: string): StoreContent {
  return {
    store: {
      ...storeInput.parse({
        name: slug,
        live: true,
        hours: { windows: always },
        fulfillment: {
          dineIn: true,
          tables: 4,
          zones: [{ id: "centro", name: "Centro", feeCents: 700, minOrderCents: 2000 }],
        },
      }),
      id: slug,
      slug,
    },
    categories: [{ id: `${slug}-c`, name: "Lanches", position: 0, visible: true }],
    products: [{ ...productInput.parse({ name: "X-Teste", priceCents: 3000, categoryId: `${slug}-c` }), id: `${slug}-p` }],
    banners: [],
  };
}

const checkout = (over: Partial<CheckoutInput> = {}): CheckoutInput => ({
  storeSlug: "loja-a",
  idempotencyKey: crypto.randomUUID(),
  lines: [{ productId: "loja-a-p", quantity: 1 }],
  mode: "retirada",
  customerName: "Cliente Teste",
  customerPhone: `149${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`,
  payment: "pix",
  ...over,
});

const ids = { a: "", b: "" };
beforeAll(async () => {
  const db = await getDb();
  await db.insert(user).values(["a", "b"].map((k) => ({ id: `dono-${k}`, name: k, email: `${k}@teste.local` })));
  const rows = await db
    .insert(tenant)
    .values(["a", "b"].map((k) => ({ slug: `loja-${k}`, name: k, ownerId: `dono-${k}`, status: "ativa" as const, trialEndsAt: new Date() })))
    .returning();
  ids.a = rows[0].id;
  ids.b = rows[1].id;
}, 60_000);

beforeEach(async () => {
  state.user = null;
  state.writes = [];
  state.stores = new Map([["loja-a", makeStore("loja-a")], ["loja-b", makeStore("loja-b")]]);
  const db = await getDb();
  await db.delete(order).where(eq(order.tenantId, ids.a));
  await db.delete(coupon).where(eq(coupon.tenantId, ids.a));
  await db.update(tenant).set({ status: "ativa", plan: "completo" }).where(eq(tenant.id, ids.a));
});

const ordersOfA = async () => (await getDb()).select().from(order).where(eq(order.tenantId, ids.a));

describe("placeOrder", () => {
  it("computes the total on the server, including the delivery fee", async () => {
    const r = await placeOrder(checkout({ mode: "entrega", zoneId: "centro", address: "Rua Um, 10" }));
    expect(r.ok).toBe(true);
    expect((await ordersOfA())[0]).toMatchObject({ subtotalCents: 3000, deliveryCents: 700, totalCents: 3700 });
  });

  it("creates a single order when the same attempt is sent several times at once", async () => {
    const same = checkout();
    const results = await Promise.all(Array.from({ length: 6 }, () => placeOrder(same)));
    const tokens = results.map((r) => (r.ok ? r.data.token : r.error));
    expect(new Set(tokens).size).toBe(1);
    expect(await ordersOfA()).toHaveLength(1);
  });

  it("gives simultaneous orders distinct numbers", async () => {
    const results = await Promise.all(Array.from({ length: 8 }, () => placeOrder(checkout())));
    expect(results.every((r) => r.ok)).toBe(true);
    expect(new Set((await ordersOfA()).map((o) => o.number)).size).toBe(8);
  });

  it("never lets a coupon pass its limit, and gives the use back on cancel", async () => {
    const db = await getDb();
    await db.insert(coupon).values({ tenantId: ids.a, code: "UNICO", kind: "valor", value: 500, maxUses: 1 });
    const results = await Promise.all(Array.from({ length: 4 }, () => placeOrder(checkout({ couponCode: "unico" }))));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    const [placed] = await ordersOfA();
    expect(placed).toMatchObject({ discountCents: 500, totalCents: 2500, couponCode: "UNICO" });

    state.user = { id: "dono-a", role: "usuario" };
    expect((await setOrderStatus(placed.id, "cancelado")).ok).toBe(true);
    expect((await db.select().from(coupon).where(eq(coupon.tenantId, ids.a)))[0].uses).toBe(0);
  });

  it("refuses when the store cannot sell", async () => {
    const db = await getDb();
    await db.update(tenant).set({ status: "suspensa" }).where(eq(tenant.id, ids.a));
    expect((await placeOrder(checkout())).ok).toBe(false);
    await db.update(tenant).set({ status: "ativa" }).where(eq(tenant.id, ids.a));
    (state.stores.get("loja-a") as StoreContent).store.hours.paused = true;
    expect((await placeOrder(checkout())).ok).toBe(false);
    expect(await ordersOfA()).toHaveLength(0);
  });

  it("refuses products from another store, low minimums, bad tables and short change", async () => {
    const bad = [
      checkout({ lines: [{ productId: "loja-b-p", quantity: 1 }] }),
      checkout({ mode: "mesa", table: 5 }),
      checkout({ payment: "dinheiro", changeForCents: 1000 }),
      checkout({ couponCode: "NAOEXISTE" }),
    ];
    for (const input of bad) expect((await placeOrder(input)).ok).toBe(false);
    (state.stores.get("loja-a") as StoreContent).products[0].priceCents = 1500;
    expect((await placeOrder(checkout({ mode: "entrega", zoneId: "centro", address: "Rua Um, 10" }))).ok).toBe(false);
    expect(await ordersOfA()).toHaveLength(0);
  });

  it("limits repeated orders from one phone", async () => {
    const customerPhone = "14999990000";
    for (let i = 0; i < 5; i++) expect((await placeOrder(checkout({ customerPhone }))).ok).toBe(true);
    expect((await placeOrder(checkout({ customerPhone }))).ok).toBe(false);
  });
});

describe("isolation between stores", () => {
  it("does not let one merchant touch another's order, product or coupon", async () => {
    await placeOrder(checkout());
    const [mine] = await ordersOfA();
    const db = await getDb();
    const [c] = await db.insert(coupon).values({ tenantId: ids.a, code: "DELES", kind: "valor", value: 1 }).returning();

    state.user = { id: "dono-b", role: "usuario" };
    expect((await setOrderStatus(mine.id, "preparando")).ok).toBe(false);
    expect((await deleteProduct("loja-a-p")).ok).toBe(false);
    expect((await saveProduct("loja-a-p", { name: "X", priceCents: 1, categoryId: "loja-b-c" })).ok).toBe(false);
    expect((await saveProduct(null, { name: "X", priceCents: 1, categoryId: "loja-a-c" })).ok).toBe(false);
    await deleteCoupon(c.id);
    await saveCoupon(c.id, { code: "ROUBADO", kind: "valor", value: 999 });
    expect((await db.select().from(coupon).where(eq(coupon.id, c.id)))[0]).toMatchObject({ code: "DELES", value: 1 });
    expect((await ordersOfA())[0].status).toBe("novo");
    expect(state.writes).toEqual([]);
  });

  it("keeps panel actions closed to visitors and subscriptions closed to merchants", async () => {
    expect((await deleteProduct("loja-a-p")).ok).toBe(false);
    state.user = { id: "dono-a", role: "usuario" };
    expect((await setSubscription({ tenantId: ids.a, plan: "completo", status: "ativa" })).ok).toBe(false);
  });

  it("does not leak or apply coupons across stores or plans", async () => {
    const db = await getDb();
    await db.insert(coupon).values({ tenantId: ids.a, code: "SOAQUI", kind: "valor", value: 100 });
    expect((await checkCoupon("loja-b", "SOAQUI", 5000)).ok).toBe(false);
    expect((await checkCoupon("loja-a", "soaqui", 5000)).ok).toBe(true);
    await db.update(tenant).set({ plan: "essencial" }).where(eq(tenant.id, ids.a));
    expect((await checkCoupon("loja-a", "SOAQUI", 5000)).ok).toBe(false);
    expect((await placeOrder(checkout({ couponCode: "SOAQUI" }))).ok).toBe(false);
  });
});

describe("order status", () => {
  it("only moves forward through valid steps", async () => {
    await placeOrder(checkout());
    const [o] = await ordersOfA();
    state.user = { id: "dono-a", role: "usuario" };
    expect((await setOrderStatus(o.id, "concluido")).ok).toBe(false);
    for (const s of ["preparando", "pronto", "concluido"] as const) expect((await setOrderStatus(o.id, s)).ok).toBe(true);
    expect((await setOrderStatus(o.id, "cancelado")).ok).toBe(false);
  });
});

describe("saveStore", () => {
  const storeA = () => state.stores.get("loja-a") as StoreContent;
  beforeEach(() => {
    state.user = { id: "dono-a", role: "usuario" };
  });

  it("lets a store that lost the tables module keep saving, but not switch tables on", async () => {
    const db = await getDb();
    await db.update(tenant).set({ plan: "essencial" }).where(eq(tenant.id, ids.a));
    expect((await saveStore({ hours: { ...storeA().store.hours, paused: true } })).ok).toBe(true);
    storeA().store.fulfillment.dineIn = false;
    expect((await saveStore({ fulfillment: { ...storeA().store.fulfillment, dineIn: true } })).ok).toBe(false);
  });

  it("switches tables off when the operator moves a store to a plan without them", async () => {
    state.user = { id: "op", role: "admin" };
    expect((await setSubscription({ tenantId: ids.a, plan: "essencial", status: "ativa" })).ok).toBe(true);
    expect(state.writes).toEqual(["store:loja-a"]);
  });

  it("only publishes a store that can take orders", async () => {
    storeA().store.live = false;
    expect((await saveStore({ live: true })).ok).toBe(true);
    storeA().products = [];
    expect((await saveStore({ live: true })).ok).toBe(false);
  });
});
