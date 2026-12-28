"use server";

import { and, eq } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { TRIAL_DAYS, planKeys, plans } from "@/config/brand";
import {
  type ActionResult,
  type Banner,
  type Category,
  type Product,
  type StoreContent,
  type StoreInput,
  bannerInput,
  categoryInput,
  couponInput,
  productInput,
  slugSchema,
  storeInput,
} from "@/domain/types";
import { currentTenant, currentUser } from "../auth";
import { content, storeTag } from "../content";
import { getDb } from "../db";
import { type Tenant, address, coupon, tenant } from "../db/schema";
import { fail, invalid } from "./shared";

const reserved = new Set(["admin", "api", "app", "painel", "operacao", "comanda", "suporte", "www", "loja"]);

/**
 * Loads the signed-in merchant's own store. Every write below goes through it,
 * so an id from another store is never found and never changed.
 */
async function mine(): Promise<{ shop: Tenant; current: StoreContent } | null> {
  const shop = await currentTenant();
  if (!shop) return null;
  const current = await content.getStore(shop.slug);
  return current ? { shop, current } : null;
}

const denied = () => fail("Entre na sua conta para continuar");
const owns = (list: { id: string }[], id: string | null) => id === null || list.some((x) => x.id === id);

async function attempt<T>(label: string, work: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await work() };
  } catch (error) {
    console.error(label, error);
    return fail("Não foi possível salvar. Tente de novo");
  }
}

export async function createStore(raw: {
  name: string;
  slug: string;
  segment: string;
  accent: string;
}): Promise<ActionResult<{ slug: string }>> {
  const me = await currentUser();
  if (!me) return denied();
  const parsed = z
    .object({
      name: z.string().trim().min(2, "Informe o nome da loja").max(60),
      slug: slugSchema,
      segment: z.string().max(40),
      accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    })
    .safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  const { name, slug, segment, accent } = parsed.data;
  if (reserved.has(slug)) return fail("Este endereço é reservado. Escolha outro");
  if (await currentTenant()) return fail("Sua conta já tem uma loja");
  if (await content.getStore(slug)) return fail("Este endereço já está em uso");

  const db = await getDb();
  const [created] = await db
    .insert(tenant)
    .values({ slug, name, ownerId: me.id, trialEndsAt: new Date(Date.now() + TRIAL_DAYS * 86_400_000) })
    .onConflictDoNothing()
    .returning({ id: tenant.id });
  if (!created) return fail("Este endereço já está em uso");

  const weekdays = [2, 3, 4, 5, 6, 0];
  const result = await attempt("createStore", async () => {
    await content.createStore(
      slug,
      storeInput.parse({
        name,
        segment,
        theme: { accent },
        hours: { windows: weekdays.map((weekday) => ({ weekday, open: "18:00", close: "23:00" })) },
      }),
    );
    updateTag(storeTag(slug));
    return { slug };
  });
  // Without content the store is unusable, so release the address for a new try.
  if (!result.ok) await db.delete(tenant).where(eq(tenant.id, created.id));
  return result;
}

/** Updates only the given parts of the store. */
export async function saveStore(patch: Partial<StoreInput>): Promise<ActionResult> {
  const ctx = await mine();
  if (!ctx) return denied();
  const parsed = storeInput.safeParse({ ...ctx.current.store, ...patch });
  if (!parsed.success) return invalid(parsed.error);
  const { store: before, products } = ctx.current;
  const next = parsed.data;
  // Checked only when switched on, so a store that changes plan can still save everything else.
  if (next.fulfillment.dineIn && !before.fulfillment.dineIn && !plans[ctx.shop.plan].modules.includes("mesas"))
    return fail("Pedido em mesa faz parte do plano Completo");
  if (next.live && !before.live) {
    if (!products.some((p) => p.available)) return fail("Cadastre pelo menos um produto antes de publicar");
    if (next.hours.windows.length === 0) return fail("Defina os horários antes de publicar");
    const { delivery, zones, pickup, dineIn } = next.fulfillment;
    if (!(delivery && zones.length) && !pickup && !dineIn) return fail("Ative entrega com bairros, retirada ou mesa");
  }
  return attempt("saveStore", async () => {
    await content.updateStore(ctx.shop.slug, parsed.data);
    if (parsed.data.name !== ctx.shop.name) {
      const db = await getDb();
      await db.update(tenant).set({ name: parsed.data.name }).where(eq(tenant.id, ctx.shop.id));
    }
    updateTag(storeTag(ctx.shop.slug));
  });
}

export async function saveCategory(id: string | null, raw: unknown): Promise<ActionResult<Category>> {
  const ctx = await mine();
  if (!ctx) return denied();
  const parsed = categoryInput.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  if (!owns(ctx.current.categories, id)) return fail("Categoria não encontrada");
  return attempt("saveCategory", async () => {
    const saved = await content.saveCategory(ctx.shop.slug, id, parsed.data);
    updateTag(storeTag(ctx.shop.slug));
    return saved;
  });
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const ctx = await mine();
  if (!ctx) return denied();
  if (!owns(ctx.current.categories, id)) return fail("Categoria não encontrada");
  if (ctx.current.products.some((p) => p.categoryId === id))
    return fail("Mova ou exclua os produtos desta categoria antes");
  return attempt("deleteCategory", async () => {
    await content.deleteCategory(ctx.shop.slug, id);
    updateTag(storeTag(ctx.shop.slug));
  });
}

export async function saveProduct(id: string | null, raw: unknown): Promise<ActionResult<Product>> {
  const ctx = await mine();
  if (!ctx) return denied();
  const parsed = productInput.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  if (!owns(ctx.current.products, id)) return fail("Produto não encontrado");
  if (!owns(ctx.current.categories, parsed.data.categoryId)) return fail("Escolha uma categoria");
  const optionIds = parsed.data.optionGroups.flatMap((g) => g.options.map((o) => o.id));
  if (new Set(optionIds).size !== optionIds.length) return fail("Há opções repetidas neste produto");
  const limit = plans[ctx.shop.plan].maxProducts;
  if (id === null && ctx.current.products.length >= limit)
    return fail(`Seu plano permite até ${limit} produtos`);
  return attempt("saveProduct", async () => {
    const saved = await content.saveProduct(ctx.shop.slug, id, parsed.data);
    updateTag(storeTag(ctx.shop.slug));
    return saved;
  });
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  const ctx = await mine();
  if (!ctx) return denied();
  if (!owns(ctx.current.products, id)) return fail("Produto não encontrado");
  return attempt("deleteProduct", async () => {
    await content.deleteProduct(ctx.shop.slug, id);
    updateTag(storeTag(ctx.shop.slug));
  });
}

export async function saveBanner(id: string | null, raw: unknown): Promise<ActionResult<Banner>> {
  const ctx = await mine();
  if (!ctx) return denied();
  const parsed = bannerInput.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  if (!owns(ctx.current.banners, id)) return fail("Banner não encontrado");
  if (id === null && ctx.current.banners.length >= 10) return fail("O limite é de 10 banners");
  return attempt("saveBanner", async () => {
    const saved = await content.saveBanner(ctx.shop.slug, id, parsed.data);
    updateTag(storeTag(ctx.shop.slug));
    return saved;
  });
}

export async function deleteBanner(id: string): Promise<ActionResult> {
  const ctx = await mine();
  if (!ctx) return denied();
  if (!owns(ctx.current.banners, id)) return fail("Banner não encontrado");
  return attempt("deleteBanner", async () => {
    await content.deleteBanner(ctx.shop.slug, id);
    updateTag(storeTag(ctx.shop.slug));
  });
}

const signatures: { type: string; test: (b: Uint8Array) => boolean }[] = [
  { type: "image/jpeg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { type: "image/png", test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  {
    type: "image/webp",
    test: (b) => String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP",
  },
];

/** Expects a FormData with a "file" entry. The type comes from the bytes, not from the browser. */
export async function uploadImage(form: FormData): Promise<ActionResult<{ url: string }>> {
  if (!(await currentTenant())) return denied();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("Escolha uma imagem");
  if (file.size > 4 * 1024 * 1024) return fail("A imagem deve ter até 4 MB");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = signatures.find((s) => s.test(bytes))?.type;
  if (!type) return fail("Use uma imagem JPG, PNG ou WebP");
  return attempt("uploadImage", async () => ({
    url: await content.uploadImage({ bytes, type, name: `${crypto.randomUUID()}.${type.slice(6)}` }),
  }));
}

export async function saveCoupon(id: string | null, raw: unknown): Promise<ActionResult> {
  const shop = await currentTenant();
  if (!shop) return denied();
  if (!plans[shop.plan].modules.includes("cupons")) return fail("Cupons fazem parte do plano Profissional");
  const parsed = couponInput.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  const db = await getDb();
  const [same] = await db
    .select({ id: coupon.id })
    .from(coupon)
    .where(and(eq(coupon.tenantId, shop.id), eq(coupon.code, parsed.data.code)));
  if (same && same.id !== id) return fail("Já existe um cupom com este código");
  return attempt("saveCoupon", async () => {
    if (id === null) await db.insert(coupon).values({ ...parsed.data, tenantId: shop.id });
    else await db.update(coupon).set(parsed.data).where(and(eq(coupon.id, id), eq(coupon.tenantId, shop.id)));
    refresh();
  });
}

export async function deleteCoupon(id: string): Promise<ActionResult> {
  const shop = await currentTenant();
  if (!shop) return denied();
  const db = await getDb();
  await db.delete(coupon).where(and(eq(coupon.id, String(id)), eq(coupon.tenantId, shop.id)));
  refresh();
  return { ok: true, data: undefined };
}

export async function saveAddress(raw: {
  label: string;
  street: string;
  complement: string;
}): Promise<ActionResult> {
  const me = await currentUser();
  if (!me) return denied();
  const parsed = z
    .object({
      label: z.string().trim().min(1, "Dê um nome ao endereço").max(40),
      street: z.string().trim().min(5, "Informe rua e número").max(200),
      complement: z.string().trim().max(100),
    })
    .safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  const db = await getDb();
  const saved = await db.select({ id: address.id }).from(address).where(eq(address.userId, me.id));
  if (saved.length >= 10) return fail("O limite é de 10 endereços");
  await db.insert(address).values({ ...parsed.data, userId: me.id });
  refresh();
  return { ok: true, data: undefined };
}

export async function deleteAddress(id: string): Promise<ActionResult> {
  const me = await currentUser();
  if (!me) return denied();
  const db = await getDb();
  await db.delete(address).where(and(eq(address.id, String(id)), eq(address.userId, me.id)));
  refresh();
  return { ok: true, data: undefined };
}

/** Platform operator only: activates, suspends or changes the plan of a store. */
export async function setSubscription(raw: {
  tenantId: string;
  plan: string;
  status: string;
}): Promise<ActionResult> {
  const me = await currentUser();
  if (me?.role !== "admin") return fail("Acesso restrito");
  const parsed = z
    .object({ tenantId: z.string(), plan: z.enum(planKeys), status: z.enum(["teste", "ativa", "suspensa"]) })
    .safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  const { tenantId, plan, status } = parsed.data;
  const db = await getDb();
  const rows = await db.update(tenant).set({ plan, status }).where(eq(tenant.id, tenantId)).returning({ slug: tenant.slug });
  if (!rows.length) return fail("Loja não encontrada");
  const { slug } = rows[0];
  // The public page is cached without knowing the plan, so switch table ordering off in the store itself.
  if (!plans[plan].modules.includes("mesas")) {
    const current = await content.getStore(slug);
    if (current?.store.fulfillment.dineIn) {
      const { store } = current;
      const input = storeInput.parse({ ...store, fulfillment: { ...store.fulfillment, dineIn: false } });
      const saved = await attempt("setSubscription", () => content.updateStore(slug, input));
      if (!saved.ok) return fail("O plano mudou, mas não foi possível desligar as mesas. Tente de novo");
      updateTag(storeTag(slug));
    }
  }
  refresh();
  return { ok: true, data: undefined };
}
