import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { requireTenant } from "@/server/auth";
import { content } from "@/server/content";

/** The signed-in merchant's store, read fresh (not cached) so editors never start from stale data. */
export const getPanel = cache(async (next: string = "/painel") => {
  const shop = await requireTenant(next);
  const data = await content.getStore(shop.slug);
  if (!data) notFound();
  return { shop, ...data };
});
