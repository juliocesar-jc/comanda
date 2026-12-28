"use server";

import { and, count, eq, gt, isNull, lt, or, sql } from "drizzle-orm";
import { openState } from "@/domain/hours";
import { nextStatuses } from "@/domain/format";
import { type CouponRule, PricingError, couponProblem, quote } from "@/domain/pricing";
import {
  type ActionResult,
  type CheckoutInput,
  type OrderStatus,
  checkoutSchema,
  orderStatuses,
  slugSchema,
} from "@/domain/types";
import { plans } from "@/config/brand";
import { currentTenant, currentUser, tenantAccess } from "../auth";
import { getStoreContent } from "../content";
import { getDb } from "../db";
import { coupon, order, tenant } from "../db/schema";
import { listBoardOrders } from "../queries";
import { fail, invalid } from "./shared";

class OrderError extends Error {}

export async function placeOrder(raw: CheckoutInput): Promise<ActionResult<{ token: string }>> {
  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  const input = parsed.data;
  const db = await getDb();
  const now = new Date();

  const [content, [shop], me] = await Promise.all([
    getStoreContent(input.storeSlug),
    db.select().from(tenant).where(eq(tenant.slug, input.storeSlug)).limit(1),
    currentUser(),
  ]);
  if (!content || !shop || !content.store.live) return fail("Esta loja não está recebendo pedidos");
  if (!tenantAccess(shop, now).canSell) return fail("Esta loja não está recebendo pedidos");

  const sameAttempt = and(eq(order.tenantId, shop.id), eq(order.idempotencyKey, input.idempotencyKey));
  const [repeated] = await db.select({ token: order.token }).from(order).where(sameAttempt);
  if (repeated) return { ok: true, data: repeated };

  const { store } = content;
  const status = openState(store.hours, now);
  if (!status.open) return fail(`A loja está fechada. ${status.label}`);
  if (!store.fulfillment.payments.includes(input.payment)) return fail("Forma de pagamento indisponível");
  const modules = plans[shop.plan].modules;
  if (input.mode === "mesa" && (!modules.includes("mesas") || input.table! > store.fulfillment.tables))
    return fail("Mesa inválida. Leia o QR Code de novo");

  const [recent] = await db
    .select({ n: count() })
    .from(order)
    .where(
      and(
        eq(order.tenantId, shop.id),
        eq(order.customerPhone, input.customerPhone),
        gt(order.createdAt, new Date(now.getTime() - 10 * 60_000)),
      ),
    );
  if (recent.n >= 5) return fail("Muitos pedidos seguidos. Aguarde alguns minutos ou ligue para a loja");

  try {
    const token = await db.transaction(async (tx) => {
      // Updating the store row first serializes order numbering for this store.
      const [{ number }] = await tx
        .update(tenant)
        .set({ lastOrderNumber: sql`${tenant.lastOrderNumber} + 1` })
        .where(eq(tenant.id, shop.id))
        .returning({ number: tenant.lastOrderNumber });
      const [raced] = await tx.select({ token: order.token }).from(order).where(sameAttempt);
      if (raced) return raced.token;

      let rule: CouponRule | null = null;
      if (input.couponCode) {
        if (!modules.includes("cupons")) throw new OrderError("Cupom inválido");
        const [found] = await tx
          .select()
          .from(coupon)
          .where(and(eq(coupon.tenantId, shop.id), eq(coupon.code, input.couponCode)));
        if (!found) throw new OrderError("Cupom inválido");
        rule = found;
      }
      const priced = quote(content, { ...input, coupon: rule }, now);
      if (priced.zone && priced.subtotalCents < priced.zone.minOrderCents)
        throw new OrderError("O pedido não atingiu o mínimo para este bairro");
      if (input.payment === "dinheiro" && input.changeForCents && input.changeForCents < priced.totalCents)
        throw new OrderError("O troco deve ser para um valor maior que o total");

      if (rule) {
        const used = await tx
          .update(coupon)
          .set({ uses: sql`${coupon.uses} + 1` })
          .where(
            and(
              eq(coupon.tenantId, shop.id),
              eq(coupon.code, input.couponCode!),
              or(isNull(coupon.maxUses), lt(coupon.uses, coupon.maxUses)),
            ),
          )
          .returning({ id: coupon.id });
        if (used.length === 0) throw new OrderError("Cupom esgotado");
      }

      const [created] = await tx
        .insert(order)
        .values({
          tenantId: shop.id,
          number,
          token: crypto.randomUUID().replaceAll("-", ""),
          idempotencyKey: input.idempotencyKey,
          userId: me?.id ?? null,
          mode: input.mode,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          zoneName: priced.zone?.name ?? null,
          address: input.mode === "entrega" ? input.address : "",
          addressComplement: input.mode === "entrega" ? input.addressComplement : "",
          tableNumber: input.mode === "mesa" ? input.table : null,
          payment: input.payment,
          changeForCents: input.payment === "dinheiro" ? (input.changeForCents ?? null) : null,
          lines: priced.lines,
          subtotalCents: priced.subtotalCents,
          deliveryCents: priced.deliveryCents,
          discountCents: priced.discountCents,
          totalCents: priced.totalCents,
          couponCode: rule ? input.couponCode : null,
          etaMinutes: priced.zone?.etaMinutes ?? store.fulfillment.pickupEtaMinutes,
          note: input.note,
        })
        .returning({ token: order.token });
      return created.token;
    });
    return { ok: true, data: { token } };
  } catch (error) {
    if (error instanceof OrderError || error instanceof PricingError) return fail(error.message);
    console.error("placeOrder", error);
    return fail("Não foi possível enviar o pedido. Tente de novo");
  }
}

/** Lets the checkout preview a discount. placeOrder validates everything again. */
export async function checkCoupon(
  storeSlug: string,
  code: string,
  subtotalCents: number,
): Promise<ActionResult<CouponRule>> {
  const slug = slugSchema.safeParse(storeSlug);
  const wanted = String(code).trim().toUpperCase().slice(0, 24);
  if (!slug.success || !wanted || !Number.isInteger(subtotalCents)) return fail("Cupom inválido");
  const db = await getDb();
  const [row] = await db
    .select({ coupon, plan: tenant.plan })
    .from(coupon)
    .innerJoin(tenant, eq(tenant.id, coupon.tenantId))
    .where(and(eq(tenant.slug, slug.data), eq(coupon.code, wanted)));
  if (!row || !plans[row.plan].modules.includes("cupons")) return fail("Cupom inválido");
  const problem = couponProblem(row.coupon, subtotalCents, new Date());
  if (problem) return fail(problem);
  const { kind, value, minOrderCents, maxUses, uses, expiresAt, active } = row.coupon;
  return { ok: true, data: { kind, value, minOrderCents, maxUses, uses, expiresAt, active } };
}

export async function setOrderStatus(orderId: string, status: OrderStatus): Promise<ActionResult> {
  const shop = await currentTenant();
  if (!shop) return fail("Entre na sua conta");
  if (!orderStatuses.includes(status)) return fail("Status inválido");
  const db = await getDb();
  const mine = and(eq(order.id, String(orderId)), eq(order.tenantId, shop.id));
  const [current] = await db.select().from(order).where(mine);
  if (!current) return fail("Pedido não encontrado");
  if (!nextStatuses(current.status, current.mode).includes(status))
    return fail("Este pedido já mudou de etapa. Atualize a página");

  const changed = await db.transaction(async (tx) => {
    const rows = await tx
      .update(order)
      .set({ status })
      .where(and(mine, eq(order.status, current.status)))
      .returning({ id: order.id });
    if (rows.length && status === "cancelado" && current.couponCode)
      await tx
        .update(coupon)
        .set({ uses: sql`greatest(${coupon.uses} - 1, 0)` })
        .where(and(eq(coupon.tenantId, shop.id), eq(coupon.code, current.couponCode)));
    return rows.length > 0;
  });
  return changed ? { ok: true, data: undefined } : fail("Este pedido já mudou de etapa. Atualize a página");
}

/** Same data as /api/painel/pedidos, answered by the page's own instance. Used by the hosted demo. */
export async function boardOrders() {
  const shop = await currentTenant();
  return shop ? listBoardOrders(shop.id) : null;
}
