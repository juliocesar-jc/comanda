import { money } from "@/domain/format";
import { effectivePrice, startingPrice } from "@/domain/pricing";
import type { Product } from "@/domain/types";
import { cn } from "@/lib/cn";

/** Promo price with the old one struck through, or "a partir de" when required options raise it. */
export function PriceTag({ product, className }: { product: Product; className?: string }) {
  const price = startingPrice(product);
  const from = price !== effectivePrice(product);
  const extra = price - effectivePrice(product);
  const promo = product.promoPriceCents !== null;
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2 font-ticket font-medium tabular", className)}>
      {from && <span className="font-sans text-[0.8em] font-medium text-muted">a partir de</span>}
      {promo && (
        <s className="text-[0.85em] font-normal text-muted">
          <span className="sr-only">de </span>
          {money(product.priceCents + extra)}
        </s>
      )}
      <span className={cn(promo && "rounded-sm bg-accent px-1.5 text-accent-ink")}>
        {promo && <span className="sr-only">por </span>}
        {money(price)}
      </span>
    </p>
  );
}
