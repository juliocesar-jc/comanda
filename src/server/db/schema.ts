import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { PlanKey } from "@/config/brand";
import type { PricedLine } from "@/domain/pricing";
import type { CouponInput, FulfillmentMode, OrderStatus, PaymentMethod } from "@/domain/types";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/* ---- Better Auth tables ---- */
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /** "admin" is the platform operator. Granted only by the admin:grant script. */
  role: text("role").$type<"usuario" | "admin">().notNull().default("usuario"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

/* ---- Comanda ---- */
export type TenantStatus = "teste" | "ativa" | "suspensa";

/** Commercial record of a store. Its content lives in Hygraph under the same slug. */
export const tenant = pgTable(
  "tenant",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id),
    plan: text("plan").$type<PlanKey>().notNull().default("completo"),
    status: text("status").$type<TenantStatus>().notNull().default("teste"),
    trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }).notNull(),
    lastOrderNumber: integer("last_order_number").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  // One store per owner in this version; drop this index to allow several.
  (t) => [uniqueIndex("tenant_owner_uq").on(t.ownerId)],
);

export const coupon = pgTable(
  "coupon",
  {
    id: id(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenant.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    kind: text("kind").$type<CouponInput["kind"]>().notNull(),
    value: integer("value").notNull(),
    minOrderCents: integer("min_order_cents").notNull().default(0),
    maxUses: integer("max_uses"),
    uses: integer("uses").notNull().default(0),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("coupon_tenant_code_uq").on(t.tenantId, t.code),
    check("coupon_uses_ck", sql`${t.maxUses} is null or ${t.uses} <= ${t.maxUses}`),
  ],
);

export const order = pgTable(
  "order",
  {
    id: id(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenant.id),
    /** Sequential per store: what staff and customer say out loud. */
    number: integer("number").notNull(),
    /** Unguessable id used in the public tracking URL. */
    token: text("token").notNull().unique(),
    idempotencyKey: text("idempotency_key").notNull(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    status: text("status").$type<OrderStatus>().notNull().default("novo"),
    mode: text("mode").$type<FulfillmentMode>().notNull(),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    zoneName: text("zone_name"),
    address: text("address").notNull().default(""),
    addressComplement: text("address_complement").notNull().default(""),
    tableNumber: integer("table_number"),
    payment: text("payment").$type<PaymentMethod>().notNull(),
    changeForCents: integer("change_for_cents"),
    lines: jsonb("lines").$type<PricedLine[]>().notNull(),
    subtotalCents: integer("subtotal_cents").notNull(),
    deliveryCents: integer("delivery_cents").notNull(),
    discountCents: integer("discount_cents").notNull(),
    totalCents: integer("total_cents").notNull(),
    couponCode: text("coupon_code"),
    etaMinutes: integer("eta_minutes"),
    note: text("note").notNull().default(""),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("order_tenant_number_uq").on(t.tenantId, t.number),
    uniqueIndex("order_tenant_idem_uq").on(t.tenantId, t.idempotencyKey),
    index("order_tenant_created_idx").on(t.tenantId, t.createdAt),
    index("order_user_idx").on(t.userId),
  ],
);

export const address = pgTable(
  "address",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    street: text("street").notNull(),
    complement: text("complement").notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [index("address_user_idx").on(t.userId)],
);

export type Tenant = typeof tenant.$inferSelect;
export type Order = typeof order.$inferSelect;
export type Coupon = typeof coupon.$inferSelect;
export type Address = typeof address.$inferSelect;
