import { UtensilsCrossed } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/cn";

/** Hosts the image optimizer may fetch. Keep in sync with next.config.ts. */
function optimizable(src: string) {
  if (src.startsWith("/")) return !src.startsWith("/api/");
  const { hostname } = new URL(src);
  return hostname.endsWith(".graphassets.com") || hostname === "images.unsplash.com";
}

/** Fills its positioned parent. Shows a quiet placeholder when there is no photo. */
export function Photo({ src, alt, sizes, preload, className }: { src: string; alt: string; sizes: string; preload?: boolean; className?: string }) {
  if (!src)
    return (
      <span aria-hidden className="absolute inset-0 grid place-items-center bg-wash text-ink/25">
        <UtensilsCrossed className="size-1/4 max-h-10 max-w-10" />
      </span>
    );
  return <Image src={src} alt={alt} fill sizes={sizes} preload={preload} unoptimized={!optimizable(src)} className={cn("object-cover", className)} />;
}
