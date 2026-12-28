import {
  type Banner,
  type Category,
  type Product,
  type StoreContent,
  type StoreInput,
  bannerInput,
  categoryInput,
  productInput,
  storeInput,
} from "@/domain/types";
import { type ContentProvider, byPosition } from "./provider";

const endpoint = process.env.HYGRAPH_ENDPOINT ?? "";
const token = process.env.HYGRAPH_TOKEN ?? "";
export const hygraphConfigured = Boolean(endpoint && token);

const PAGE = 100;

async function gql<T>(query: string, variables: Record<string, unknown> = {}, attempt = 0): Promise<T> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  // The free plan limits requests per second; a rejected request was not executed.
  if (response.status === 429 && attempt < 4) {
    await new Promise((r) => setTimeout(r, 300 * 2 ** attempt + Math.random() * 200));
    return gql(query, variables, attempt + 1);
  }
  const body = (await response.json().catch(() => null)) as { data?: T; errors?: { message: string }[] } | null;
  if (!response.ok || !body || body.errors?.length)
    throw new Error(`Hygraph ${response.status}: ${body?.errors?.map((e) => e.message).join("; ") ?? "sem resposta"}`);
  return body.data as T;
}

/** Drops nulls at any depth, so schema defaults apply to fields left empty in Hygraph. */
function withoutNulls(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutNulls);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).flatMap(([k, v]) => (v === null ? [] : [[k, withoutNulls(v)]])),
  );
}
const compact = (row: Record<string, unknown>) => withoutNulls(row) as Record<string, unknown>;

type Row = Record<string, unknown> & { id: string };
const CATEGORY = "id name position visible";
const PRODUCT =
  "id name description priceCents promoPriceCents imageUrl available featured position tags optionGroups category { id }";
const BANNER = "id title subtitle imageUrl position active";

const toCategory = (r: Row): Category => ({ ...categoryInput.parse(compact(r)), id: r.id });
const toBanner = (r: Row): Banner => ({ ...bannerInput.parse(compact(r)), id: r.id });
const toProduct = (r: Row): Product => ({
  ...productInput.parse({ ...compact(r), categoryId: (r.category as { id: string } | null)?.id ?? "sem-categoria" }),
  id: r.id,
});

async function pages(field: string, selection: string, slug: string): Promise<Row[]> {
  const rows: Row[] = [];
  for (;;) {
    const data = await gql<{ rows: Row[] }>(
      `query($slug: String!, $skip: Int!) {
        rows: ${field}(where: { store: { slug: $slug } }, first: ${PAGE}, skip: $skip, stage: PUBLISHED, orderBy: createdAt_ASC) { ${selection} }
      }`,
      { slug, skip: rows.length },
    );
    rows.push(...data.rows);
    if (data.rows.length < PAGE) return rows;
  }
}

async function save(model: "Category" | "Product" | "Banner", selection: string, slug: string, id: string | null, data: object) {
  const result = id
    ? await gql<{ row: Row | null }>(
        `mutation($id: ID!, $data: ${model}UpdateInput!) { row: update${model}(where: { id: $id }, data: $data) { ${selection} } }`,
        { id, data },
      )
    : await gql<{ row: Row | null }>(
        `mutation($data: ${model}CreateInput!) { row: create${model}(data: $data) { ${selection} } }`,
        { data: { ...data, store: { connect: { slug } } } },
      );
  if (!result.row) throw new Error("Registro não encontrado");
  await gql(`mutation($id: ID!) { publish${model}(where: { id: $id }, to: PUBLISHED) { id } }`, { id: result.row.id });
  return result.row;
}

async function remove(model: "Category" | "Product" | "Banner", id: string) {
  await gql(`mutation($id: ID!) { delete${model}(where: { id: $id }) { id } }`, { id });
}

export const hygraphProvider: ContentProvider = {
  name: "hygraph",
  async listSlugs() {
    const slugs: string[] = [];
    for (;;) {
      const { stores } = await gql<{ stores: { slug: string }[] }>(
        `query($skip: Int!) { stores(first: ${PAGE}, skip: $skip, stage: PUBLISHED) { slug } }`,
        { skip: slugs.length },
      );
      slugs.push(...stores.map((s) => s.slug));
      if (stores.length < PAGE) return slugs;
    }
  },
  async getStore(slug): Promise<StoreContent | null> {
    const { store } = await gql<{ store: Row | null }>(
      `query($slug: String!) { store(where: { slug: $slug }, stage: PUBLISHED) {
        id slug name tagline about segment logoUrl coverUrl live theme contact hours fulfillment sections
      } }`,
      { slug },
    );
    if (!store) return null;
    const [categories, products, banners] = await Promise.all([
      pages("categories", CATEGORY, slug),
      pages("products", PRODUCT, slug),
      pages("banners", BANNER, slug),
    ]);
    return {
      store: { ...storeInput.parse(compact(store)), id: store.id, slug },
      categories: categories.map(toCategory).sort(byPosition),
      products: products.map(toProduct).sort(byPosition),
      banners: banners.map(toBanner).sort(byPosition),
    };
  },
  async createStore(slug, input: StoreInput) {
    await gql(`mutation($data: StoreCreateInput!) { createStore(data: $data) { id } }`, { data: { ...input, slug } });
    await gql(`mutation($slug: String!) { publishStore(where: { slug: $slug }, to: PUBLISHED) { id } }`, { slug });
  },
  async updateStore(slug, input) {
    await gql(
      `mutation($slug: String!, $data: StoreUpdateInput!) { updateStore(where: { slug: $slug }, data: $data) { id } }`,
      { slug, data: input },
    );
    await gql(`mutation($slug: String!) { publishStore(where: { slug: $slug }, to: PUBLISHED) { id } }`, { slug });
  },
  saveCategory: async (slug, id, input) => toCategory(await save("Category", CATEGORY, slug, id, input)),
  deleteCategory: (_slug, id) => remove("Category", id),
  saveProduct: async (slug, id, { categoryId, ...input }) =>
    toProduct(await save("Product", PRODUCT, slug, id, { ...input, category: { connect: { id: categoryId } } })),
  deleteProduct: (_slug, id) => remove("Product", id),
  saveBanner: async (slug, id, input) => toBanner(await save("Banner", BANNER, slug, id, input)),
  deleteBanner: (_slug, id) => remove("Banner", id),
  async uploadImage(file) {
    type Post = Record<"url" | "date" | "key" | "signature" | "algorithm" | "policy" | "credential", string> & {
      securityToken: string | null;
    };
    const { createAsset: asset } = await gql<{
      createAsset: { id: string; url: string; upload: { requestPostData: Post } };
    }>(
      `mutation($name: String!) { createAsset(data: { fileName: $name }) {
        id url upload { requestPostData { url date key signature algorithm policy credential securityToken } }
      } }`,
      { name: file.name },
    );
    const post = asset.upload.requestPostData;
    const form = new FormData();
    form.append("X-Amz-Date", post.date);
    form.append("key", post.key);
    form.append("X-Amz-Signature", post.signature);
    form.append("X-Amz-Algorithm", post.algorithm);
    form.append("policy", post.policy);
    form.append("X-Amz-Credential", post.credential);
    if (post.securityToken) form.append("X-Amz-Security-Token", post.securityToken);
    form.append("file", new Blob([file.bytes], { type: file.type }), file.name);
    const uploaded = await fetch(post.url, { method: "POST", body: form, signal: AbortSignal.timeout(30_000) });
    if (!uploaded.ok) throw new Error(`Envio da imagem falhou (${uploaded.status})`);
    await gql(`mutation($id: ID!) { publishAsset(where: { id: $id }, to: PUBLISHED) { id } }`, { id: asset.id });
    return asset.url;
  },
};
