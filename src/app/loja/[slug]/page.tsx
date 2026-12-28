import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment, type ReactNode, Suspense } from "react";
import { Menu } from "@/components/loja/menu";
import { Ordering } from "@/components/loja/ordering";
import { About, Banners, Featured, Info, hasInfo } from "@/components/loja/sections";
import { StoreHeader } from "@/components/loja/store-header";
import { StoreSkeleton } from "@/components/loja/skeletons";
import { Logo } from "@/components/ui/logo";
import type { Section, StoreContent } from "@/domain/types";
import { themeStyle } from "@/lib/theme";
import { content, getStoreContent } from "@/server/content";

export async function generateStaticParams() {
  const slugs = await content.listSlugs();
  // Cache Components needs at least one param to validate the route.
  return (slugs.length ? slugs : ["brasa-burger"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/loja/[slug]">): Promise<Metadata> {
  const data = await getStoreContent((await params).slug);
  if (!data) return { title: "Loja não encontrada" };
  const { store } = data;
  const title = store.segment ? `${store.name}: ${store.segment}` : store.name;
  const description = store.tagline || store.about.slice(0, 155) || `Peça direto de ${store.name}.`;
  return {
    title,
    description,
    openGraph: { title, description, images: store.coverUrl ? [store.coverUrl] : undefined },
    robots: store.live ? undefined : { index: false },
  };
}

export default function StorePage({ params }: PageProps<"/loja/[slug]">) {
  return (
    <Suspense fallback={<StoreSkeleton />}>
      <Store params={params} />
    </Suspense>
  );
}

async function Store({ params }: Pick<PageProps<"/loja/[slug]">, "params">) {
  const data = await getStoreContent((await params).slug);
  if (!data) notFound();
  return <div style={themeStyle(data.store.theme)} className="min-h-dvh">{data.store.live ? <Storefront {...data} /> : <Preparing {...data} />}</div>;
}

function Storefront({ store, categories, products, banners }: StoreContent) {
  const visible = categories.filter((c) => c.visible);
  const ids = new Set(visible.map((c) => c.id));
  const menu = products.filter((p) => ids.has(p.categoryId));
  const featured = menu.filter((p) => p.featured);
  const active = banners.filter((b) => b.active);

  const render = ({ kind, title }: Section): ReactNode => {
    switch (kind) {
      case "banners":
        return active.length > 0 && <Banners title={title} banners={active} />;
      case "destaques":
        return featured.length > 0 && <Featured title={title} products={featured} />;
      case "cardapio":
        return <Menu title={title || "Cardápio"} categories={visible} products={menu} layout={store.theme.menuLayout} />;
      case "sobre":
        return store.about.trim() && <About title={title} text={store.about} />;
      case "horarios":
        return hasInfo(store) && <Info title={title} store={store} />;
    }
  };

  return (
    <>
      <StoreHeader store={store} />
      <Ordering slug={store.slug} storeName={store.name} products={menu} tables={store.fulfillment.dineIn ? store.fulfillment.tables : 0}>
        <main className="pb-12">
          {store.sections.filter((s) => s.enabled).map((s) => (
            <Fragment key={s.kind}>{render(s)}</Fragment>
          ))}
        </main>
      </Ordering>
      <footer className="border-t-2 border-dashed border-line px-4 py-8 text-center text-sm text-muted">
        <p>Pagamento na entrega ou na retirada, direto para {store.name}.</p>
        <Link href="/" className="mt-2 inline-flex min-h-11 items-center gap-2">
          Loja feita com <Logo className="text-base! text-ink" />
        </Link>
      </footer>
    </>
  );
}

function Preparing({ store }: StoreContent) {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-12">
      <div className="w-full max-w-sm ticket-edge bg-surface px-6 py-12 text-center">
        <p className="font-ticket text-xs tracking-[0.2em] text-muted uppercase">Comanda em aberto</p>
        <h1 className="mt-4 font-display text-4xl font-bold break-words">{store.name}</h1>
        <div className="my-6 tear-line" />
        <p className="font-display text-2xl">Loja em preparação</p>
        <p className="mt-2 text-muted">O cardápio está no fogo. Volte daqui a pouco.</p>
      </div>
    </main>
  );
}
