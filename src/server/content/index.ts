import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { StoreContent } from "@/domain/types";
import { hygraphConfigured, hygraphProvider } from "./hygraph";
import { localProvider } from "./local";
import type { ContentProvider } from "./provider";

export const content: ContentProvider = hygraphConfigured ? hygraphProvider : localProvider;

export const storeTag = (slug: string) => `loja:${slug}`;

/** Cached storefront content. Panel writes expire it at once with updateTag(storeTag(slug)). */
export async function getStoreContent(slug: string): Promise<StoreContent | null> {
  "use cache";
  cacheTag(storeTag(slug));
  cacheLife("days");
  return content.getStore(slug);
}
