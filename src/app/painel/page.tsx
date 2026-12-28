import type { Metadata } from "next";
import { Suspense } from "react";
import { getPanel } from "@/components/painel/data";
import { Board } from "@/components/painel/orders/board";
import { Loading } from "@/components/painel/shared";
import { brand } from "@/config/brand";
import { hostedDemo } from "@/server/db";
import { listBoardOrders } from "@/server/queries";

export const metadata: Metadata = { title: "Pedidos" };

export default function OrdersPage() {
  return (
    <Suspense fallback={<Loading label="Carregando pedidos" />}>
      <Orders />
    </Suspense>
  );
}

async function Orders() {
  const { shop, store } = await getPanel();
  const orders = await listBoardOrders(shop.id);
  return (
    <Board
      initial={JSON.parse(JSON.stringify(orders))}
      now={new Date().getTime()}
      storeName={store.name}
      storeUrl={`${brand.url}/loja/${shop.slug}`}
      live={store.live}
      demo={hostedDemo()}
    />
  );
}
