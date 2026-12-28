import { parseMoney } from "@/domain/format";
import type { Product } from "@/domain/types";
import { moneyText } from "../run";

export type DraftOption = { id: string; name: string; price: string; available: boolean };
export type DraftGroup = { id: string; name: string; min: number; max: number; options: DraftOption[] };
export type Draft = Omit<Product, "id" | "priceCents" | "promoPriceCents" | "optionGroups" | "position"> & { price: string; promo: string; groups: DraftGroup[] };

export const emptyOption = (): DraftOption => ({ id: crypto.randomUUID(), name: "", price: "", available: true });

export function toDraft(product: Product | null, categoryId: string): Draft {
  return {
    name: product?.name ?? "",
    description: product?.description ?? "",
    categoryId: product?.categoryId ?? categoryId,
    imageUrl: product?.imageUrl ?? "",
    available: product?.available ?? true,
    featured: product?.featured ?? false,
    tags: product?.tags ?? [],
    price: product ? moneyText(product.priceCents) : "",
    promo: product?.promoPriceCents != null ? moneyText(product.promoPriceCents) : "",
    groups: (product?.optionGroups ?? []).map((g) => ({
      ...g,
      options: g.options.map((o) => ({ ...o, price: o.priceCents ? moneyText(o.priceCents) : "" })),
    })),
  };
}

/** Turns the form back into a product, or says which fields need attention. */
export function fromDraft(d: Draft, position: number) {
  const errors: Record<string, string> = {};
  const price = parseMoney(d.price);
  const promo = d.promo.trim() ? parseMoney(d.promo) : null;
  if (!d.name.trim()) errors.name = "Dê um nome ao produto";
  if (!d.categoryId) errors.categoryId = "Escolha uma categoria";
  if (price === null) errors.priceCents = "Informe o preço, por exemplo 24,90";
  if (d.promo.trim() && promo === null) errors.promoPriceCents = "Preço promocional inválido";
  else if (promo !== null && price !== null && promo >= price) errors.promoPriceCents = "Precisa ser menor que o preço";

  const optionGroups = d.groups.map((g, i) => {
    const options = g.options.map((o) => {
      const cents = o.price.trim() ? parseMoney(o.price) : 0;
      if (!o.name.trim() || cents === null) errors[`group.${i}`] = "Preencha o nome de cada opção e confira os preços";
      return { id: o.id, name: o.name.trim(), priceCents: cents ?? 0, available: o.available };
    });
    if (!g.name.trim()) errors[`group.${i}`] = "Dê um nome a este grupo";
    else if (!options.length) errors[`group.${i}`] = "Adicione pelo menos uma opção";
    else if (g.min > options.length) errors[`group.${i}`] = "O mínimo é maior que o número de opções";
    return { id: g.id, name: g.name.trim(), min: g.min, max: g.max, options };
  });

  const { name, description, categoryId, imageUrl, available, featured, tags } = d;
  const rest = { name, description, categoryId, imageUrl, available, featured, tags };
  const product = { ...rest, name: name.trim(), priceCents: price ?? 0, promoPriceCents: promo, position, optionGroups };
  return { errors, product };
}
