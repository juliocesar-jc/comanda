import type { Metadata } from "next";
import { Suspense } from "react";
import { getPanel } from "@/components/painel/data";
import { type LiveCheck, Settings } from "@/components/painel/settings";
import { Loading, Panel } from "@/components/painel/shared";
import { plans } from "@/config/brand";
import { money } from "@/domain/format";
import { tenantAccess } from "@/server/auth";

export const metadata: Metadata = { title: "Ajustes" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  const { shop, store, categories, products } = await getPanel("/painel/ajustes");
  const { fulfillment, contact, hours } = store;
  const visible = new Set(categories.filter((c) => c.visible).map((c) => c.id));
  const checks: LiveCheck[] = [
    { required: true, ok: products.some((p) => p.available && visible.has(p.categoryId)), text: "Pelo menos um produto no cardápio", href: "/painel/cardapio" },
    { required: true, ok: hours.windows.length > 0, text: "Horário de funcionamento", href: "#horarios" },
    { required: true, ok: fulfillment.pickup || fulfillment.dineIn || (fulfillment.delivery && fulfillment.zones.length > 0), text: fulfillment.delivery ? "Bairros de entrega" : "Uma forma de atendimento", href: "/painel/entrega" },
    { required: true, ok: !!(contact.whatsapp || contact.phone), text: "WhatsApp ou telefone", href: "#dados" },
    { required: false, ok: !!(contact.street && contact.city), text: "Endereço da loja", href: "#dados" },
    { required: false, ok: !!store.logoUrl, text: "Logo da loja", href: "/painel/aparencia" },
    ...(fulfillment.payments.includes("pix") ? [{ required: false, ok: !!fulfillment.pixKey, text: "Chave Pix", href: "/painel/entrega" }] : []),
  ];
  const plan = plans[shop.plan];
  const access = tenantAccess(shop);

  return (
    <Settings store={store} checks={checks}>
      <div id="plano" className="scroll-mt-20">
        <Panel title="Seu plano">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-display text-2xl font-extrabold">{plan.name}</p>
            <p className="font-ticket text-lg">{money(plan.priceCents)} por mês</p>
          </div>
          <p className={`text-sm font-semibold ${access.canSell ? "text-good" : "text-bad"}`}>{access.label}</p>
          <ul className="tear-line mt-3 grid gap-1 pt-3 text-sm sm:grid-cols-2">
            {plan.features.map((f) => <li key={f}>{f}</li>)}
          </ul>
          <p className="mt-3 text-sm text-muted">Zero comissão por pedido. Para mudar de plano ou ativar a assinatura, fale com o suporte.</p>
        </Panel>
      </div>
    </Settings>
  );
}
