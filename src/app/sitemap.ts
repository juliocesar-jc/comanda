import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { brand } from "@/config/brand";
import { content } from "@/server/content";

async function storeSlugs() {
  "use cache";
  cacheLife("hours");
  return content.listSlugs();
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await storeSlugs();
  return [{ url: brand.url }, ...slugs.map((slug) => ({ url: `${brand.url}/loja/${slug}` }))];
}
