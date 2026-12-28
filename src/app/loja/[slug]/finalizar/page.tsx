import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Checkout } from "@/components/loja/checkout";
import { AccountFill } from "@/components/loja/checkout-account";
import { FormSkeleton } from "@/components/loja/skeletons";
import { openState } from "@/domain/hours";
import type { Store } from "@/domain/types";
import { themeStyle } from "@/lib/theme";
import { currentUser } from "@/server/auth";
import { content, getStoreContent } from "@/server/content";
import { listAddresses, storeCanSell, storeHasModule } from "@/server/queries";

export const metadata: Metadata = { title: "Fechar pedido", robots: { index: false } };

export async function generateStaticParams() {
  const slugs = await content.listSlugs();
  return (slugs.length ? slugs : ["brasa-burger"]).map((slug) => ({ slug }));
}

export default function CheckoutPage({ params }: PageProps<"/loja/[slug]/finalizar">) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Pick<PageProps<"/loja/[slug]/finalizar">, "params">) {
  const data = await getStoreContent((await params).slug);
  if (!data) notFound();
  const { store, categories, products } = data;
  if (!store.live) redirect(`/loja/${store.slug}`);
  const visible = categories.filter((c) => c.visible);
  const ids = new Set(visible.map((c) => c.id));
  return (
    <main style={themeStyle(store.theme)} className="min-h-dvh">
      <Checkout
        slug={store.slug}
        store={{ name: store.name, fulfillment: store.fulfillment, contact: store.contact }}
        categories={visible}
        products={products.filter((p) => ids.has(p.categoryId))}
        hasCoupons={hasCoupons(store.slug)}
        status={
          <Suspense fallback={null}>
            <ClosedWarning store={store} />
          </Suspense>
        }
        account={
          <Suspense fallback={<div className="h-11" />}>
            <Account slug={store.slug} />
          </Suspense>
        }
      />
    </main>
  );
}

async function hasCoupons(slug: string) {
  await connection();
  return storeHasModule(slug, "cupons");
}

async function ClosedWarning({ store }: { store: Store }) {
  await connection();
  const sells = await storeCanSell(store.slug);
  const state = openState(store.hours, new Date());
  if (sells && state.open) return null;
  return (
    <p role="alert" className="mt-4 rounded-control border-2 border-bad bg-surface p-3 font-semibold text-bad">
      {sells ? `A loja está fechada. ${state.label}. Sua comanda fica guardada.` : "Esta loja não está recebendo pedidos agora."}
    </p>
  );
}

async function Account({ slug }: { slug: string }) {
  const me = await currentUser();
  if (!me)
    return (
      <p className="flex min-h-11 flex-wrap items-center gap-x-1.5 text-[15px] text-muted">
        Já tem conta?
        <Link href={`/entrar?next=${encodeURIComponent(`/loja/${slug}/finalizar`)}`} className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-4">
          Entrar
        </Link>
        ou peça sem cadastro.
      </p>
    );
  const addresses = await listAddresses(me.id);
  return <AccountFill name={me.name} addresses={addresses.map(({ id, label, street, complement }) => ({ id, label, street, complement }))} />;
}
