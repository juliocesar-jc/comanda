import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type ProductInput, productInput, storeInput } from "@/domain/types";

// The local provider resolves ./.data from process.cwd() when it is imported,
// so each test runs in a fresh temp folder and re-imports the module.
let originalCwd: string;
let sandbox: string;
let savedVercel: string | undefined;

beforeEach(async () => {
  originalCwd = process.cwd();
  savedVercel = process.env.VERCEL;
  delete process.env.VERCEL;
  sandbox = await mkdtemp(path.join(os.tmpdir(), "comanda-local-"));
  process.chdir(sandbox);
  vi.resetModules();
});

afterEach(async () => {
  process.chdir(originalCwd);
  if (savedVercel !== undefined) process.env.VERCEL = savedVercel;
  await rm(sandbox, { recursive: true, force: true });
});

async function load() {
  return (await import("@/server/content/local")).localProvider;
}

const SLUG = "loja-teste";
const product = (name: string, priceCents = 2000): ProductInput =>
  productInput.parse({ name, priceCents, categoryId: "c1" });

async function createdStore(provider: Awaited<ReturnType<typeof load>>) {
  await provider.createStore(SLUG, storeInput.parse({ name: "Loja Teste" }));
}

describe("localProvider: loja", () => {
  it("creates a store and reads it back", async () => {
    const provider = await load();
    await createdStore(provider);
    const content = await provider.getStore(SLUG);
    expect(content?.store).toMatchObject({ name: "Loja Teste", slug: SLUG });
    expect(content?.products).toEqual([]);
  });

  it("refuses to create a store on a slug already in use", async () => {
    const provider = await load();
    await createdStore(provider);
    await expect(createdStore(provider)).rejects.toThrow("Este endereço já está em uso");
  });

  it("updates the store and keeps its id", async () => {
    const provider = await load();
    await createdStore(provider);
    const before = await provider.getStore(SLUG);
    await provider.updateStore(SLUG, storeInput.parse({ name: "Nova Loja", live: true }));
    const after = await provider.getStore(SLUG);
    expect(after?.store.name).toBe("Nova Loja");
    expect(after?.store.live).toBe(true);
    expect(after?.store.id).toBe(before?.store.id);
  });

  it("returns null for an unknown slug", async () => {
    const provider = await load();
    expect(await provider.getStore("nao-existe")).toBeNull();
  });

  it("rejects a path traversal slug without reading or writing outside .data", async () => {
    const provider = await load();
    expect(await provider.getStore("../segredo")).toBeNull();
    await expect(provider.createStore("../../fora", storeInput.parse({ name: "Fora" }))).rejects.toThrow();
    await expect(provider.saveProduct("../segredo", null, product("X"))).rejects.toThrow();
  });
});

describe("localProvider: categoria, produto e banner", () => {
  it("creates, updates and deletes a product without duplicating it", async () => {
    const provider = await load();
    await createdStore(provider);
    const created = await provider.saveProduct(SLUG, null, product("Burger", 2000));
    await provider.saveProduct(SLUG, created.id, product("Burger", 2500));

    let content = await provider.getStore(SLUG);
    expect(content?.products).toHaveLength(1);
    expect(content?.products[0]).toMatchObject({ id: created.id, priceCents: 2500 });

    await provider.deleteProduct(SLUG, created.id);
    content = await provider.getStore(SLUG);
    expect(content?.products).toEqual([]);
  });

  it("refuses to update a product id that does not exist", async () => {
    const provider = await load();
    await createdStore(provider);
    await expect(provider.saveProduct(SLUG, "inexistente", product("X"))).rejects.toThrow("Registro não encontrado");
  });

  it("saves and deletes categories and banners", async () => {
    const provider = await load();
    await createdStore(provider);
    const category = await provider.saveCategory(SLUG, null, { name: "Lanches", position: 0, visible: true });
    const banner = await provider.saveBanner(SLUG, null, {
      title: "Promo",
      subtitle: "",
      imageUrl: "",
      position: 0,
      active: true,
    });
    let content = await provider.getStore(SLUG);
    expect(content?.categories.map((c) => c.id)).toEqual([category.id]);
    expect(content?.banners.map((b) => b.id)).toEqual([banner.id]);

    await provider.deleteCategory(SLUG, category.id);
    await provider.deleteBanner(SLUG, banner.id);
    content = await provider.getStore(SLUG);
    expect(content?.categories).toEqual([]);
    expect(content?.banners).toEqual([]);
  });

  it("sorts products by position on read", async () => {
    const provider = await load();
    await createdStore(provider);
    await provider.saveProduct(SLUG, null, { ...product("Segundo"), position: 2 });
    await provider.saveProduct(SLUG, null, { ...product("Primeiro"), position: 1 });
    const content = await provider.getStore(SLUG);
    expect(content?.products.map((p) => p.name)).toEqual(["Primeiro", "Segundo"]);
  });

  it("keeps all 20 products when saves run concurrently", async () => {
    const provider = await load();
    await createdStore(provider);
    await Promise.all(Array.from({ length: 20 }, (_, i) => provider.saveProduct(SLUG, null, product(`Item ${i}`))));
    const content = await provider.getStore(SLUG);
    expect(content?.products).toHaveLength(20);
    expect(new Set(content?.products.map((p) => p.name)).size).toBe(20);
  });
});

describe("localProvider: listagem", () => {
  it("lists stores that were saved", async () => {
    const provider = await load();
    await createdStore(provider);
    expect(await provider.listSlugs()).toContain(SLUG);
  });
});
