import type { Metadata } from "next";
import { Suspense } from "react";
import { getPanel } from "@/components/painel/data";
import { Menu } from "@/components/painel/menu/menu";
import { Loading } from "@/components/painel/shared";
import { plans } from "@/config/brand";

export const metadata: Metadata = { title: "Cardápio" };

export default function MenuPage() {
  return (
    <Suspense fallback={<Loading label="Carregando cardápio" />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  const { shop, categories, products } = await getPanel("/painel/cardapio");
  return <Menu categories={categories} products={products} limit={plans[shop.plan].maxProducts} />;
}
