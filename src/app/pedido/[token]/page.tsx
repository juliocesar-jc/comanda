import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { OrderView } from "@/components/loja/order-view";
import { FormSkeleton } from "@/components/loja/skeletons";
import { getStoreContent } from "@/server/content";
import { getOrderByToken } from "@/server/queries";

export const metadata: Metadata = { title: "Seu pedido", robots: { index: false, follow: false } };

export default function OrderPage({ params }: PageProps<"/pedido/[token]">) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <Order params={params} />
    </Suspense>
  );
}

async function Order({ params }: Pick<PageProps<"/pedido/[token]">, "params">) {
  const { token } = await params;
  await connection();
  const order = await getOrderByToken(token);
  if (!order) notFound();
  const data = await getStoreContent(order.storeSlug);
  return <OrderView order={order} store={data?.store} />;
}
