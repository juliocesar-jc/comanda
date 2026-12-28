import type { Metadata } from "next";
import { Suspense } from "react";
import { Coupons } from "@/components/painel/coupons";
import { getPanel } from "@/components/painel/data";
import { Loading, Locked } from "@/components/painel/shared";
import { plans } from "@/config/brand";
import { listCoupons } from "@/server/queries";

export const metadata: Metadata = { title: "Cupons" };

export default function CouponsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  const { shop } = await getPanel("/painel/cupons");
  if (!plans[shop.plan].modules.includes("cupons"))
    return <Locked title="Cupons" needs="profissional" what="Crie códigos de desconto ou entrega grátis para o cliente voltar." />;
  const coupons = await listCoupons(shop.id);
  return <Coupons coupons={coupons} now={new Date().getTime()} />;
}
