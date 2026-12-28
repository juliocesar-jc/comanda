import { Photo } from "@/components/ui/photo";
import { money } from "@/domain/format";

export function CardPreview({ name, description, imageUrl, tags, priceCents, promoCents, from }: { name: string; description: string; imageUrl: string; tags: string[]; priceCents: number | null; promoCents: number | null; from: boolean }) {
  return (
    <div className="flex gap-3 rounded-card border border-line bg-surface p-3">
      <div className="min-w-0 flex-1">
        <p className="font-display leading-snug font-bold break-words">{name || "Nome do produto"}</p>
        <p className="mt-0.5 line-clamp-2 text-sm break-words text-muted">{description || "A descrição aparece aqui."}</p>
        <p className="tabular mt-2 flex flex-wrap items-baseline gap-x-2 font-semibold">
          {from && <span className="text-sm font-normal text-muted">a partir de</span>}
          {priceCents === null ? "R$ --" : money(promoCents ?? priceCents)}
          {promoCents !== null && priceCents !== null && <s className="text-sm font-normal text-muted">{money(priceCents)}</s>}
        </p>
        {!!tags.length && (
          <p className="mt-1.5 flex flex-wrap gap-1">
            {tags.map((t) => <span key={t} className="rounded bg-wash px-1.5 py-0.5 text-xs font-semibold">{t}</span>)}
          </p>
        )}
      </div>
      <div className="relative size-24 shrink-0 overflow-hidden rounded-control">
        <Photo src={imageUrl} alt="" sizes="96px" />
      </div>
    </div>
  );
}
