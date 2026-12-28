import type { FulfillmentMode, OrderStatus, PaymentMethod } from "./types";

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const money = (cents: number) => brl.format(cents / 100);

/** Parses "12,50", "R$ 1.234,56" or "12.5" into cents. Returns null when it is not a price. */
export function parseMoney(text: string): number | null {
  const raw = text.replace(/[R$\s]/g, "");
  if (!/^\d[\d.,]*$/.test(raw)) return null;
  const normalized = raw.includes(",")
    ? raw.replace(/\./g, "").replace(",", ".")
    : /^\d{1,3}(\.\d{3})+$/.test(raw)
      ? raw.replace(/\./g, "")
      : raw;
  if (!/^\d+(\.\d{0,2})?$/.test(normalized)) return null;
  return Math.round(Number(normalized) * 100);
}

export const phone = (digits: string) =>
  digits.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");

export const slugify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");

export const statusLabels: Record<OrderStatus, string> = {
  novo: "Novo",
  preparando: "Em preparo",
  pronto: "Pronto",
  em_entrega: "Saiu para entrega",
  concluido: "Concluído",
  cancelado: "Cancelado",
};

export const paymentLabels: Record<PaymentMethod, string> = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  credito: "Cartão de crédito",
  debito: "Cartão de débito",
};

export const modeLabels: Record<FulfillmentMode, string> = {
  entrega: "Entrega",
  retirada: "Retirada",
  mesa: "Mesa",
};

/** Valid next steps for an order. Finished and cancelled orders are final. */
export function nextStatuses(status: OrderStatus, mode: FulfillmentMode): OrderStatus[] {
  switch (status) {
    case "novo":
      return ["preparando", "cancelado"];
    case "preparando":
      return ["pronto", "cancelado"];
    case "pronto":
      return mode === "entrega" ? ["em_entrega", "cancelado"] : ["concluido", "cancelado"];
    case "em_entrega":
      return ["concluido", "cancelado"];
    default:
      return [];
  }
}
