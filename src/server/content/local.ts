import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { type StoreContent, slugSchema } from "@/domain/types";
import { demoStores } from "./demo";
import { type ContentProvider, byPosition } from "./provider";

const root = process.env.VERCEL
  ? path.join(os.tmpdir(), "comanda")
  : path.join(process.cwd(), ".data");
const storesDir = path.join(root, "content");
export const uploadsDir = path.join(root, "uploads");

// slugSchema only allows [a-z0-9-], which also rules out path traversal.
const fileOf = (slug: string) => path.join(storesDir, `${slugSchema.parse(slug)}.json`);

async function read(slug: string): Promise<StoreContent | null> {
  if (!slugSchema.safeParse(slug).success) return null;
  try {
    return JSON.parse(await readFile(fileOf(slug), "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    const demo = demoStores.find((d) => d.store.slug === slug);
    return demo ? structuredClone(demo) : null;
  }
}

async function write(content: StoreContent) {
  await mkdir(storesDir, { recursive: true });
  const target = fileOf(content.store.slug);
  const temp = `${target}.${crypto.randomUUID()}.tmp`;
  await writeFile(temp, JSON.stringify(content, null, 2));
  await rename(temp, target);
}

/** Serializes read-modify-write cycles per store inside this process. */
const queues = new Map<string, Promise<unknown>>();
function mutate<T>(slug: string, change: (c: StoreContent) => T): Promise<T> {
  const run = async () => {
    const content = await read(slug);
    if (!content) throw new Error("Loja não encontrada");
    const result = change(content);
    await write(content);
    return result;
  };
  const next = (queues.get(slug) ?? Promise.resolve()).then(run, run);
  queues.set(slug, next.catch(() => undefined));
  return next;
}

function upsert<T extends { id: string }>(list: T[], id: string | null, input: Omit<T, "id">): T {
  if (id === null) {
    const created = { ...input, id: crypto.randomUUID() } as T;
    list.push(created);
    return created;
  }
  const index = list.findIndex((item) => item.id === id);
  if (index < 0) throw new Error("Registro não encontrado");
  return (list[index] = { ...input, id } as T);
}

export const localProvider: ContentProvider = {
  name: "local",
  async listSlugs() {
    const files = await readdir(storesDir).catch(() => [] as string[]);
    const saved = files.filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
    return [...new Set([...demoStores.map((d) => d.store.slug), ...saved])];
  },
  async getStore(slug) {
    const content = await read(slug);
    if (!content) return null;
    content.categories.sort(byPosition);
    content.products.sort(byPosition);
    content.banners.sort(byPosition);
    return content;
  },
  async createStore(slug, input) {
    if (await read(slug)) throw new Error("Este endereço já está em uso");
    await write({
      store: { ...input, slug, id: crypto.randomUUID() },
      categories: [],
      products: [],
      banners: [],
    });
  },
  async updateStore(slug, input) {
    await mutate(slug, (c) => {
      c.store = { ...input, id: c.store.id, slug };
    });
  },
  saveCategory: (slug, id, input) => mutate(slug, (c) => upsert(c.categories, id, input)),
  deleteCategory: (slug, id) =>
    mutate(slug, (c) => {
      c.categories = c.categories.filter((x) => x.id !== id);
    }),
  saveProduct: (slug, id, input) => mutate(slug, (c) => upsert(c.products, id, input)),
  deleteProduct: (slug, id) =>
    mutate(slug, (c) => {
      c.products = c.products.filter((x) => x.id !== id);
    }),
  saveBanner: (slug, id, input) => mutate(slug, (c) => upsert(c.banners, id, input)),
  deleteBanner: (slug, id) =>
    mutate(slug, (c) => {
      c.banners = c.banners.filter((x) => x.id !== id);
    }),
  async uploadImage(file) {
    await mkdir(uploadsDir, { recursive: true });
    const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const name = `${crypto.randomUUID()}.${extension}`;
    await writeFile(path.join(uploadsDir, name), file.bytes);
    return `/api/uploads/${name}`;
  },
};
