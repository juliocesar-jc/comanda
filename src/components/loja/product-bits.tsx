import type { Product } from "@/domain/types";

/** Stands in for a missing photo: the dish initial set like a shop sign. */
export function NoPhoto({ name }: { name: string }) {
  return (
    <span aria-hidden className="absolute inset-0 grid place-items-center rounded-[inherit] bg-wash">
      <span className="absolute inset-2 rounded-[inherit] border-2 border-dashed border-line" />
      <span className="font-display text-6xl leading-none font-bold text-ink/25">{name.trim().charAt(0).toUpperCase()}</span>
    </span>
  );
}

export function Tags({ product }: { product: Product }) {
  if (product.tags.length === 0) return null;
  return (
    <p className="mt-1 flex flex-wrap gap-x-2 font-ticket text-[11px] tracking-wide text-muted uppercase">
      {product.tags.map((t, i) => (
        <span key={t}>
          {i > 0 && <span aria-hidden className="mr-2">/</span>}
          {t}
        </span>
      ))}
    </p>
  );
}
