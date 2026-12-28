import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { productInput, storeInput } from "@/domain/types";

type Call = { query: string; variables: Record<string, unknown> };
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

let calls: Call[];
function stubFetch(handler: (call: Call) => Response | Promise<Response>) {
  calls = [];
  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    const call = JSON.parse(String(init.body)) as Call;
    calls.push(call);
    return handler(call);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function load() {
  return (await import("@/server/content/hygraph")).hygraphProvider;
}

beforeEach(() => {
  process.env.HYGRAPH_ENDPOINT = "https://hygraph.test/graphql";
  process.env.HYGRAPH_TOKEN = "token-de-teste";
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.HYGRAPH_ENDPOINT;
  delete process.env.HYGRAPH_TOKEN;
});

const storeRow = (over: Record<string, unknown> = {}) => ({
  id: "s1",
  slug: "loja-teste",
  name: "Loja Teste",
  tagline: "Melhor da cidade",
  about: "",
  segment: "lanches",
  logoUrl: null,
  coverUrl: null,
  live: true,
  theme: null,
  contact: null,
  hours: null,
  fulfillment: null,
  sections: null,
  ...over,
});

const productRow = (over: Record<string, unknown> = {}) => ({
  id: "p1",
  name: "Burger",
  description: null,
  priceCents: 2000,
  promoPriceCents: null,
  imageUrl: null,
  available: true,
  featured: null,
  position: null,
  tags: null,
  optionGroups: null,
  category: { id: "c1" },
  ...over,
});

/** Routes a read query to the right fixture by the field it selects. */
function readRouter(data: { store?: unknown; categories?: unknown[]; products?: unknown[]; banners?: unknown[] }) {
  return (call: Call) => {
    if (call.query.includes("rows: categories")) return json({ data: { rows: data.categories ?? [] } });
    if (call.query.includes("rows: products")) return json({ data: { rows: data.products ?? [] } });
    if (call.query.includes("rows: banners")) return json({ data: { rows: data.banners ?? [] } });
    return json({ data: { store: data.store ?? null } });
  };
}

describe("hygraphProvider: leitura", () => {
  it("fills defaults for fields that are null in Hygraph", async () => {
    stubFetch(readRouter({ store: storeRow(), products: [productRow()] }));
    const content = await (await load()).getStore("loja-teste");

    expect(content?.store).toMatchObject({
      name: "Loja Teste",
      slug: "loja-teste",
      id: "s1",
      live: true,
      logoUrl: "",
      theme: { accent: "#C8371B", font: "editorial" },
      hours: { timezone: "America/Sao_Paulo", windows: [] },
      fulfillment: { delivery: true, payments: ["pix", "dinheiro", "credito", "debito"] },
    });
    expect(content?.store.sections).toHaveLength(5);
    expect(content?.products[0]).toMatchObject({
      description: "",
      promoPriceCents: null,
      featured: false,
      position: 0,
      tags: [],
      optionGroups: [],
      categoryId: "c1",
    });
  });

  it("returns null when the store does not exist", async () => {
    stubFetch(readRouter({ store: null }));
    expect(await (await load()).getStore("nao-existe")).toBeNull();
  });

  it("uses a placeholder category when a product has none", async () => {
    stubFetch(readRouter({ store: storeRow(), products: [productRow({ category: null })] }));
    const content = await (await load()).getStore("loja-teste");
    expect(content?.products[0].categoryId).toBe("sem-categoria");
  });

  it("reads every page past 100 rows", async () => {
    const categories = (from: number, count: number) =>
      Array.from({ length: count }, (_, i) => ({
        id: `c${from + i}`,
        name: `Categoria ${from + i}`,
        position: from + i,
        visible: true,
      }));
    const fetchMock = stubFetch((call) => {
      if (call.query.includes("rows: categories")) {
        const skip = call.variables.skip as number;
        return json({ data: { rows: skip === 0 ? categories(0, 100) : categories(100, 30) } });
      }
      if (call.query.includes("rows: products")) return json({ data: { rows: [] } });
      if (call.query.includes("rows: banners")) return json({ data: { rows: [] } });
      return json({ data: { store: storeRow() } });
    });

    const content = await (await load()).getStore("loja-teste");
    expect(content?.categories).toHaveLength(130);
    expect(content?.categories[129].id).toBe("c129");
    const skips = fetchMock.mock.calls
      .map((c) => JSON.parse(String((c[1] as RequestInit).body)) as Call)
      .filter((c) => c.query.includes("rows: categories"))
      .map((c) => c.variables.skip);
    expect(skips).toEqual([0, 100]);
  });

  it("retries once on 429 and then succeeds", async () => {
    let first = true;
    const fetchMock = stubFetch((call) => {
      if (first) {
        first = false;
        return new Response("", { status: 429 });
      }
      return readRouter({ store: null })(call);
    });
    expect(await (await load()).getStore("loja-teste")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("throws the GraphQL error messages", async () => {
    stubFetch(() => json({ errors: [{ message: "Campo inválido" }, { message: "Outro erro" }] }));
    await expect((await load()).getStore("loja-teste")).rejects.toThrow("Hygraph 200: Campo inválido; Outro erro");
  });

  it("throws on a non-JSON error response", async () => {
    stubFetch(() => new Response("<html>502</html>", { status: 502 }));
    await expect((await load()).listSlugs()).rejects.toThrow("Hygraph 502");
  });

  it("falls back to defaults for a null nested inside the theme JSON", async () => {
    stubFetch(readRouter({ store: storeRow({ theme: { accent: null, font: "moderna" } }) }));
    const content = await (await load()).getStore("loja-teste");
    expect(content?.store.theme.accent).toBe("#C8371B");
  });
});

describe("hygraphProvider: escrita de produto", () => {
  const input = productInput.parse({ name: "Burger", priceCents: 2000, categoryId: "c1" });

  it("creates a product connected to its store and category, then publishes it", async () => {
    stubFetch((call) => {
      if (call.query.includes("createProduct")) return json({ data: { row: productRow() } });
      return json({ data: { publishProduct: { id: "p1" } } });
    });
    const saved = await (await load()).saveProduct("loja-teste", null, input);

    expect(saved).toMatchObject({ id: "p1", categoryId: "c1", name: "Burger" });
    expect(calls).toHaveLength(2);
    expect(calls[0].query).toContain("createProduct(data");
    const data = calls[0].variables.data as Record<string, unknown>;
    expect(data.store).toEqual({ connect: { slug: "loja-teste" } });
    expect(data.category).toEqual({ connect: { id: "c1" } });
    expect(data).not.toHaveProperty("categoryId");
    expect(calls[1].query).toContain("publishProduct");
    expect(calls[1].variables).toEqual({ id: "p1" });
  });

  it("updates a product by id and publishes it without reconnecting the store", async () => {
    stubFetch((call) => {
      if (call.query.includes("updateProduct")) return json({ data: { row: productRow({ priceCents: 2500 }) } });
      return json({ data: { publishProduct: { id: "p1" } } });
    });
    const saved = await (await load()).saveProduct("loja-teste", "p1", { ...input, priceCents: 2500 });

    expect(saved.priceCents).toBe(2500);
    expect(calls[0].query).toContain("updateProduct(where");
    expect(calls[0].variables.id).toBe("p1");
    const data = calls[0].variables.data as Record<string, unknown>;
    expect(data).not.toHaveProperty("store");
    expect(data.category).toEqual({ connect: { id: "c1" } });
    expect(calls[1].query).toContain("publishProduct");
  });

  it("does not publish when the create returns no row", async () => {
    stubFetch(() => json({ data: { row: null } }));
    await expect((await load()).saveProduct("loja-teste", null, input)).rejects.toThrow("Registro não encontrado");
    expect(calls).toHaveLength(1);
  });
});

describe("hygraphProvider: escrita de loja", () => {
  it("creates a store and publishes it", async () => {
    stubFetch(() => json({ data: { createStore: { id: "s1" }, publishStore: { id: "s1" } } }));
    await (await load()).createStore("loja-teste", storeInput.parse({ name: "Loja Teste" }));
    expect(calls[0].variables.data).toMatchObject({ name: "Loja Teste", slug: "loja-teste" });
    expect(calls[1].query).toContain("publishStore");
  });
});
