import type { SectionKind } from "@/domain/types";

// Vercel exposes the production domain by itself; set NEXT_PUBLIC_APP_URL to use another one.
const vercelHost = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;

/** Change the product's identity here; nothing else hardcodes it. */
export const brand = {
  name: "Comanda",
  slogan: "Quem comanda é você.",
  description:
    "Loja própria de delivery, retirada e mesa para o seu restaurante. Mensalidade fixa e zero comissão por pedido.",
  url: process.env.NEXT_PUBLIC_APP_URL || (vercelHost ? `https://${vercelHost}` : "http://localhost:3000"),
} as const;

export const TRIAL_DAYS = 14;

export const moduleKeys = ["cupons", "bairros", "mesas", "relatorios"] as const;
export type ModuleKey = (typeof moduleKeys)[number];

export const planKeys = ["essencial", "profissional", "completo"] as const;
export type PlanKey = (typeof planKeys)[number];

export type Plan = {
  key: PlanKey;
  name: string;
  priceCents: number;
  pitch: string;
  modules: readonly ModuleKey[];
  maxProducts: number;
  features: readonly string[];
};

export const plans: Record<PlanKey, Plan> = {
  essencial: {
    key: "essencial",
    name: "Essencial",
    priceCents: 7_900,
    pitch: "Para sair do WhatsApp e ter a própria loja.",
    modules: ["bairros"],
    maxProducts: 60,
    features: ["Loja com a sua marca", "Até 60 produtos", "Entrega por bairro e retirada", "Painel de pedidos"],
  },
  profissional: {
    key: "profissional",
    name: "Profissional",
    priceCents: 14_900,
    pitch: "Para vender mais para quem já compra.",
    modules: ["bairros", "cupons", "relatorios"],
    maxProducts: 200,
    features: ["Tudo do Essencial", "Até 200 produtos", "Cupons e promoções", "Relatórios de vendas"],
  },
  completo: {
    key: "completo",
    name: "Completo",
    priceCents: 24_900,
    pitch: "Para salão e delivery no mesmo painel.",
    modules: ["bairros", "cupons", "relatorios", "mesas"],
    maxProducts: 1_000,
    features: ["Tudo do Profissional", "Até 1.000 produtos", "Pedido em mesa por QR Code"],
  },
};

export const sectionLabels: Record<SectionKind, string> = {
  banners: "Banners",
  destaques: "Destaques",
  cardapio: "Cardápio",
  sobre: "Sobre a loja",
  horarios: "Horários e endereço",
};
