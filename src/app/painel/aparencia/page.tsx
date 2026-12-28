import type { Metadata } from "next";
import { Suspense } from "react";
import { AppearanceEditor } from "@/components/painel/appearance/editor";
import { getPanel } from "@/components/painel/data";
import { Loading } from "@/components/painel/shared";

export const metadata: Metadata = { title: "Aparência" };

export default function AppearancePage() {
  return (
    <Suspense fallback={<Loading label="Carregando aparência" />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  const { store, categories, products, banners } = await getPanel("/painel/aparencia");
  return <AppearanceEditor store={store} categories={categories} products={products} banners={banners} />;
}
