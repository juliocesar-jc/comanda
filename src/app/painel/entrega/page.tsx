import type { Metadata } from "next";
import { Suspense } from "react";
import { getPanel } from "@/components/painel/data";
import { Delivery } from "@/components/painel/delivery";
import { Loading } from "@/components/painel/shared";
import { plans } from "@/config/brand";

export const metadata: Metadata = { title: "Entrega e pagamento" };

export default function DeliveryPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  const { shop, store } = await getPanel("/painel/entrega");
  return <Delivery fulfillment={store.fulfillment} tablesAllowed={plans[shop.plan].modules.includes("mesas")} />;
}
