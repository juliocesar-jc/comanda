import "server-only";
import { and, count, desc, eq, gte, inArray, ne, sql, sum } from "drizzle-orm";
import { type ModuleKey, plans } from "@/config/brand";
import type { PricedLine } from "@/domain/pricing";
import type { OrderStatus } from "@/domain/types";
import { tenantAccess } from "./auth";
import { getDb } from "./db";
import { address, coupon, order, tenant, user } from "./db/schema";

const openStatuses: OrderStatus[] = ["novo", "preparando", "pronto", "em_entrega"];

/** Live part of the storefront: whether the subscription lets the store sell right now. */
export async function storeCanSell(slug: string): Promise<boolean> {
  const db = await getDb();
  const [row] = await db.select().from(tenant).where(eq(tenant.slug, slug)).limit(1);
  return row ? tenantAccess(row).canSell : false;
}

export async function storeHasModule(slug: string, module: ModuleKey): Promise<boolean> {
  const db = await getDb();
  const [row] = await db.select({ plan: tenant.plan }).from(tenant).where(eq(tenant.slug, slug)).limit(1);
  return row ? plans[row.plan].modules.includes(module) : false;
}

/** Open orders plus the ones finished in the last 24 hours, newest first. */
export async function listBoardOrders(tenantId: string) {
  const db = await getDb();
  const [open, done] = await Promise.all([
    db
      .select()
      .from(order)
      .where(and(eq(order.tenantId, tenantId), inArray(order.status, openStatuses)))
      .orderBy(desc(order.createdAt))
      .limit(200),
    db
      .select()
      .from(order)
      .where(
        and(
          eq(order.tenantId, tenantId),
          inArray(order.status, ["concluido", "cancelado"]),
          gte(order.updatedAt, new Date(Date.now() - 86_400_000)),
        ),
      )
      .orderBy(desc(order.updatedAt))
      .limit(50),
  ]);
  return [...open, ...done];
}

/** Public tracking page. The token is unguessable, and contact details stay out of the result. */
export async function getOrderByToken(token: string) {
  if (!/^[0-9a-f]{32}$/.test(token)) return null;
  const db = await getDb();
  const [row] = await db
    .select({
      number: order.number,
      token: order.token,
      status: order.status,
      mode: order.mode,
      customerName: order.customerName,
      zoneName: order.zoneName,
      tableNumber: order.tableNumber,
      payment: order.payment,
      changeForCents: order.changeForCents,
      lines: order.lines,
      subtotalCents: order.subtotalCents,
      deliveryCents: order.deliveryCents,
      discountCents: order.discountCents,
      totalCents: order.totalCents,
      couponCode: order.couponCode,
      etaMinutes: order.etaMinutes,
      note: order.note,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      storeSlug: tenant.slug,
      storeName: tenant.name,
    })
    .from(order)
    .innerJoin(tenant, eq(tenant.id, order.tenantId))
    .where(eq(order.token, token))
    .limit(1);
  return row ?? null;
}
export type TrackedOrder = NonNullable<Awaited<ReturnType<typeof getOrderByToken>>>;

export async function listMyOrders(userId: string) {
  const db = await getDb();
  return db
    .select({
      token: order.token,
      number: order.number,
      status: order.status,
      totalCents: order.totalCents,
      lines: order.lines,
      createdAt: order.createdAt,
      storeName: tenant.name,
      storeSlug: tenant.slug,
    })
    .from(order)
    .innerJoin(tenant, eq(tenant.id, order.tenantId))
    .where(eq(order.userId, userId))
    .orderBy(desc(order.createdAt))
    .limit(50);
}

export async function listAddresses(userId: string) {
  const db = await getDb();
  return db.select().from(address).where(eq(address.userId, userId)).orderBy(desc(address.createdAt));
}

export async function listCoupons(tenantId: string) {
  const db = await getDb();
  return db.select().from(coupon).where(eq(coupon.tenantId, tenantId)).orderBy(desc(coupon.createdAt));
}

export type Report = {
  days: number;
  revenueCents: number;
  orders: number;
  averageCents: number;
  cancelled: number;
  /** One entry per day in the store's timezone, including days without sales. */
  byDay: { day: string; revenueCents: number; orders: number }[];
  byHour: { hour: number; orders: number }[];
  topProducts: { name: string; quantity: number; revenueCents: number }[];
};

export async function getReport(tenantId: string, days: 7 | 30 | 90, timezone = "America/Sao_Paulo"): Promise<Report> {
  const db = await getDb();
  const dayOf = new Intl.DateTimeFormat("en-CA", { timeZone: timezone });
  const labels = Array.from({ length: days }, (_, i) =>
    dayOf.format(new Date(Date.now() - (days - 1 - i) * 86_400_000)),
  );
  // Inlined as a literal so SELECT and GROUP BY share the exact same expression.
  const zone = sql.raw(`'${timezone.replace(/[^A-Za-z0-9_/+-]/g, "")}'`);
  const local = sql`(${order.createdAt} at time zone ${zone})`;
  const day = sql<string>`to_char(${local}, 'YYYY-MM-DD')`;
  const hour = sql<number>`extract(hour from ${local})::int`;
  const period = and(eq(order.tenantId, tenantId), sql`${day} >= ${labels[0]}`);
  const sold = and(period, ne(order.status, "cancelado"));

  const [perDay, perHour, lines, [cancelled]] = await Promise.all([
    db.select({ day, revenue: sum(order.totalCents).mapWith(Number), n: count() }).from(order).where(sold).groupBy(day),
    db.select({ hour, n: count() }).from(order).where(sold).groupBy(hour),
    db.select({ lines: order.lines }).from(order).where(sold),
    db.select({ n: count() }).from(order).where(and(period, eq(order.status, "cancelado"))),
  ]);

  const dayMap = new Map(perDay.map((d) => [d.day, d]));
  const byDay = labels.map((d) => ({
    day: d,
    revenueCents: dayMap.get(d)?.revenue ?? 0,
    orders: dayMap.get(d)?.n ?? 0,
  }));
  const hourMap = new Map(perHour.map((h) => [h.hour, h.n]));
  const products = new Map<string, { name: string; quantity: number; revenueCents: number }>();
  for (const line of lines.flatMap((l) => l.lines as PricedLine[])) {
    const item = products.get(line.productId) ?? { name: line.name, quantity: 0, revenueCents: 0 };
    item.quantity += line.quantity;
    item.revenueCents += line.totalCents;
    products.set(line.productId, item);
  }
  const revenueCents = byDay.reduce((s, d) => s + d.revenueCents, 0);
  const orders = byDay.reduce((s, d) => s + d.orders, 0);
  return {
    days,
    revenueCents,
    orders,
    averageCents: orders ? Math.round(revenueCents / orders) : 0,
    cancelled: cancelled.n,
    byDay,
    byHour: Array.from({ length: 24 }, (_, h) => ({ hour: h, orders: hourMap.get(h) ?? 0 })),
    topProducts: [...products.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 8),
  };
}

/** Platform operator view. Call only after requireAdmin(). */
export async function listTenants() {
  const db = await getDb();
  return db
    .select({
      tenant,
      ownerName: user.name,
      ownerEmail: user.email,
      orders: count(order.id),
      revenueCents: sql<number>`coalesce(sum(case when ${order.status} <> 'cancelado' then ${order.totalCents} else 0 end), 0)`.mapWith(Number),
    })
    .from(tenant)
    .innerJoin(user, eq(user.id, tenant.ownerId))
    .leftJoin(order, eq(order.tenantId, tenant.id))
    .groupBy(tenant.id, user.id)
    .orderBy(desc(tenant.createdAt));
}
