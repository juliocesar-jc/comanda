import { Plus } from "lucide-react";
import { Photo } from "@/components/ui/photo";
import { sectionLabels } from "@/config/brand";
import { money } from "@/domain/format";
import type { Banner, Category, Contact, Product, Section, Theme } from "@/domain/types";
import { cn } from "@/lib/cn";
import { themeStyle } from "@/lib/theme";

export type Look = { theme: Theme; logoUrl: string; coverUrl: string; tagline: string; about: string; sections: Section[] };

const sample = [
  { id: "a", name: "Prato da casa", description: "Aparece assim quando você cadastrar produtos.", priceCents: 2890, imageUrl: "" },
  { id: "b", name: "Outro favorito", description: "Com foto, preço e descrição.", priceCents: 1900, imageUrl: "" },
];

/** A small, non-interactive version of the storefront, painted with the theme being edited. */
export function Preview({ name, look, categories, products, banners, contact }: { name: string; look: Look; categories: Category[]; products: Product[]; banners: Banner[]; contact: Contact }) {
  const visible = new Set(categories.filter((c) => c.visible).map((c) => c.id));
  const shown = products.filter((p) => p.available && visible.has(p.categoryId));
  const list = shown.length ? shown : (sample as unknown as Product[]);
  const featured = list.filter((p) => p.featured);
  const layout = look.theme.menuLayout;

  const item = (p: Product, i: number, tile = false) => {
    const price = <p className="tabular mt-1 text-sm font-bold">{money(p.promoPriceCents ?? p.priceCents)}</p>;
    const add = <span className="grid size-6 shrink-0 place-items-center rounded-control bg-accent text-accent-ink"><Plus className="size-4" /></span>;
    const big = !tile && layout === "destaque" && i === 0;
    if (tile || layout === "grade" || big)
      return (
        <div key={p.id} className={cn("overflow-hidden rounded-card border border-line bg-surface", big && "col-span-2")}>
          <div className={cn("relative", big ? "h-32" : "h-24")}><Photo src={p.imageUrl} alt="" sizes="360px" /></div>
          <div className="p-2.5">
            <p className="line-clamp-2 font-display text-sm leading-snug font-bold">{p.name}</p>
            <div className="flex items-end justify-between gap-2">{price}{add}</div>
          </div>
        </div>
      );
    return (
      <div key={p.id} className={cn("flex gap-2.5 rounded-card border border-line bg-surface p-2.5", layout !== "lista" && "col-span-2")}>
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm leading-snug font-bold">{p.name}</p>
          <p className="line-clamp-2 text-xs text-muted">{p.description}</p>
          {price}
        </div>
        <div className="relative size-16 shrink-0 overflow-hidden rounded-control"><Photo src={p.imageUrl} alt="" sizes="64px" /></div>
      </div>
    );
  };

  return (
    <div role="img" aria-label="Prévia da sua loja com as cores e fontes escolhidas" style={themeStyle(look.theme)} className="overflow-hidden rounded-[22px] border border-line shadow-lg">
      <div aria-hidden inert className="max-h-[38rem] overflow-y-auto">
        <div className="relative h-28 bg-accent">{look.coverUrl && <Photo src={look.coverUrl} alt="" sizes="400px" />}</div>
        <div className="px-4">
          <div className="relative -mt-7 size-14 overflow-hidden rounded-card border-2 border-paper bg-surface">
            {look.logoUrl ? <Photo src={look.logoUrl} alt="" sizes="56px" /> : <span className="grid size-full place-items-center font-display text-2xl font-bold text-ink">{name.slice(0, 1).toUpperCase()}</span>}
          </div>
          <p className="mt-2 font-display text-2xl leading-tight font-bold break-words">{name}</p>
          {look.tagline && <p className="text-sm break-words text-muted">{look.tagline}</p>}
        </div>
        <div className="grid gap-5 p-4">
          {look.sections.filter((s) => s.enabled).map((s) => {
            const title = s.title && <p className="mb-2 font-display text-lg font-bold">{s.title}</p>;
            if (s.kind === "banners") {
              const active = banners.filter((b) => b.active);
              if (!active.length) return null;
              const b = active[0];
              return (
                <div key={s.kind}>
                  {title}
                  <div className="relative overflow-hidden rounded-card bg-accent p-3 text-accent-ink">
                    {b.imageUrl && <><Photo src={b.imageUrl} alt="" sizes="360px" /><span className="absolute inset-0 bg-black/45" /></>}
                    <div className={cn("relative min-h-16", b.imageUrl && "text-white")}>
                      <p className="font-display font-bold">{b.title}</p>
                      <p className="text-xs">{b.subtitle}</p>
                    </div>
                  </div>
                </div>
              );
            }
            if (s.kind === "destaques")
              return featured.length ? <div key={s.kind}>{title}<div className="grid grid-cols-2 gap-2">{featured.slice(0, 2).map((p) => item(p, 1, true))}</div></div> : null;
            if (s.kind === "cardapio") return <div key={s.kind}>{title}<div className="grid grid-cols-2 gap-2">{list.slice(0, 4).map((p, i) => item(p, i))}</div></div>;
            if (s.kind === "sobre") return look.about ? <div key={s.kind}>{title}<p className="line-clamp-5 text-sm break-words text-muted">{look.about}</p></div> : null;
            return (
              <div key={s.kind}>
                {title || <p className="mb-2 font-display text-lg font-bold">{sectionLabels[s.kind]}</p>}
                <p className="text-sm text-muted">{[contact.street, contact.neighborhood, contact.city].filter(Boolean).join(", ") || "Seu endereço e horários"}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
