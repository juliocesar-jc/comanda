import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getPanel } from "@/components/painel/data";
import { PauseSwitch, SignOut } from "@/components/painel/header";
import { BottomNav, SideNav } from "@/components/painel/nav";
import { Logo } from "@/components/ui/logo";
import { tenantAccess } from "@/server/auth";

export const metadata: Metadata = { title: "Painel", robots: { index: false } };

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-5 overflow-y-auto border-r border-line bg-surface p-3 md:flex print:hidden">
        <Link href="/painel" className="px-3 pt-2"><Logo /></Link>
        <Suspense fallback={<div className="h-32 animate-pulse rounded-card bg-wash" />}>
          <StoreBlock />
        </Suspense>
        <Suspense fallback={null}>
          <SideNav />
        </Suspense>
        <SignOut className="mt-auto" />
      </aside>
      <div className="min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
        <Suspense fallback={<div className="h-16 border-b border-line bg-surface md:hidden" />}>
          <PhoneHeader />
        </Suspense>
        <Suspense fallback={null}>
          <SubscriptionBanner />
        </Suspense>
        {/* clip, not hidden: tooltips near the edge must not widen the page, and sticky keeps working */}
        <main className="overflow-x-clip">{children}</main>
      </div>
      <Suspense fallback={null}>
        <BottomNav />
      </Suspense>
    </div>
  );
}

const viewStore = "flex min-h-11 items-center gap-2 rounded-control text-sm font-semibold hover:bg-wash";

async function StoreBlock() {
  const { shop, store } = await getPanel();
  const access = tenantAccess(shop);
  return (
    <div className="grid gap-2 border-y border-line py-3">
      <div className="px-3">
        <p className="truncate font-display text-lg leading-tight font-bold">{store.name}</p>
        <p className="text-sm text-muted">{access.label}</p>
      </div>
      <a href={`/loja/${shop.slug}`} target="_blank" rel="noreferrer" className={`${viewStore} px-3`}>
        <ExternalLink aria-hidden className="size-4" /> Ver loja
      </a>
      <PauseSwitch hours={store.hours} />
    </div>
  );
}

async function PhoneHeader() {
  const { shop, store } = await getPanel();
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-surface px-3 md:hidden print:hidden">
      <div className="min-w-0 flex-1">
        <p className="truncate font-display leading-tight font-bold">{store.name}</p>
        <a href={`/loja/${shop.slug}`} target="_blank" rel="noreferrer" className="inline-flex min-h-6 items-center gap-1.5 text-sm font-semibold text-accent">
          Ver loja <ExternalLink aria-hidden className="size-3.5" />
        </a>
      </div>
      <PauseSwitch hours={store.hours} compact />
      <SignOut className="px-2 [&]:text-xs" />
    </header>
  );
}

async function SubscriptionBanner() {
  const { shop } = await getPanel();
  const access = tenantAccess(shop);
  const ending = access.canSell && access.daysLeft !== null && access.daysLeft <= 5;
  if (access.canSell && !ending) return null;
  return (
    <p role="status" className={`px-4 py-3 text-sm font-semibold text-[#171a3b] md:px-8 print:hidden ${access.canSell ? "bg-copy-yellow" : "bg-copy-pink"}`}>
      {access.canSell
        ? `${access.label}. Fale com o suporte para ativar a assinatura e não parar de vender.`
        : `${access.label}. Sua loja não está recebendo pedidos. Fale com o suporte para reativar.`}{" "}
      <Link href="/painel/ajustes#plano" className="underline underline-offset-2">Ver plano</Link>
    </p>
  );
}
