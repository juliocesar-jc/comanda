import type {
  Banner,
  BannerInput,
  Category,
  CategoryInput,
  Product,
  ProductInput,
  StoreContent,
  StoreInput,
} from "@/domain/types";

/**
 * Where store content lives. Hygraph in production, a JSON file per store when
 * no Hygraph token is configured. Callers must check ownership before writing.
 */
export interface ContentProvider {
  readonly name: "hygraph" | "local";
  listSlugs(): Promise<string[]>;
  getStore(slug: string): Promise<StoreContent | null>;
  createStore(slug: string, input: StoreInput): Promise<void>;
  updateStore(slug: string, input: StoreInput): Promise<void>;
  saveCategory(slug: string, id: string | null, input: CategoryInput): Promise<Category>;
  deleteCategory(slug: string, id: string): Promise<void>;
  saveProduct(slug: string, id: string | null, input: ProductInput): Promise<Product>;
  deleteProduct(slug: string, id: string): Promise<void>;
  saveBanner(slug: string, id: string | null, input: BannerInput): Promise<Banner>;
  deleteBanner(slug: string, id: string): Promise<void>;
  /** Returns the public URL of the stored image. */
  uploadImage(file: { bytes: Uint8Array<ArrayBuffer>; name: string; type: string }): Promise<string>;
}

export const byPosition = <T extends { position: number; name?: string; title?: string }>(a: T, b: T) =>
  a.position - b.position || (a.name ?? a.title ?? "").localeCompare(b.name ?? b.title ?? "", "pt-BR");
