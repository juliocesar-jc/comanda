import type { Metadata } from "next";
import { Suspense } from "react";
import { getPanel } from "@/components/painel/data";
import { Loading, Locked } from "@/components/painel/shared";
import { Tables } from "@/components/painel/tables";
import { brand, plans } from "@/config/brand";

export const metadata: Metadata = { title: "Mesas" };

export default function TablesPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  const { shop, store } = await getPanel("/painel/mesas");
  if (!plans[shop.plan].modules.includes("mesas"))
    return <Locked title="Mesas" needs="completo" what="Coloque um QR Code em cada mesa e receba o pedido direto no painel, sem o garçom anotar." />;
  return <Tables fulfillment={store.fulfillment} storeName={store.name} baseUrl={`${brand.url}/loja/${shop.slug}`} />;
}
