import { LayoutDashboard } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Addresses } from "@/components/conta/addresses";
import { PageShell } from "@/components/conta/shell";
import { SignOut } from "@/components/conta/sign-out";
import { ButtonLink } from "@/components/ui/button";
import { money, statusLabels } from "@/domain/format";
import { cn } from "@/lib/cn";
import { currentTenant, requireUser } from "@/server/auth";
import { listAddresses, listMyOrders } from "@/server/queries";

export const metadata: Metadata = { title: "Minha conta", robots: { index: false } };

const when = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Sao_Paulo" });
const link = "inline-flex min-h-11 items-center font-semibold underline-offset-4 hover:underline";

async function Content() {
  const me = await requireUser("/conta");
  const [orders, addresses, shop] = await Promise.all([listMyOrders(me.id), listAddresses(me.id), currentTenant()]);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 pt-6">
        <div className="min-w-0">
          <h1 className="text-4xl font-extrabold break-words sm:text-5xl">Oi, {me.name.split(" ")[0]}.</h1>
          <p className="mt-1 break-all text-muted">{me.email}</p>
        </div>
        {shop && (
          <ButtonLink href="/painel" variant="ink">
            <LayoutDashboard aria-hidden className="size-4" /> Abrir o painel
          </ButtonLink>
        )}
      </div>

      <div className="mt-10 grid gap-12 lg:grid-cols-[1.5fr_1fr]">
        <section aria-labelledby="pedidos">
          <h2 id="pedidos" className="mb-4 text-2xl font-bold">Seus pedidos</h2>
          {orders.length === 0 ? (
            <div className="rounded-card border-2 border-dashed border-line p-6">
              <p className="text-muted">Você ainda não fez pedidos com esta conta.</p>
              <Link href="/#lojas" className={cn(link, "text-accent")}>Ver lojas de exemplo</Link>
            </div>
          ) : (
            <ul className="grid gap-4">
              {orders.map((item) => (
                <li key={item.token} className="drop-shadow-[0_6px_10px_rgb(23_26_59/0.1)]">
                  <article className="ticket-edge bg-surface px-5 py-6">
                    <p className="flex flex-wrap items-center justify-between gap-2 font-ticket text-sm">
                      <span>Nº {String(item.number).padStart(4, "0")}, {when.format(item.createdAt)}</span>
                      <span className={cn("rounded-full px-2.5 py-0.5 text-[#171a3b]", item.status === "concluido" ? "bg-[#c9efdc]" : item.status === "cancelado" ? "bg-copy-pink" : "bg-copy-yellow")}>
                        {statusLabels[item.status]}
                      </span>
                    </p>
                    <h3 className="mt-2 text-xl font-bold">{item.storeName}</h3>
                    <p className="text-muted">{item.lines.map((line) => `${line.quantity}x ${line.name}`).join(", ")}</p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 border-t border-dashed border-line pt-2">
                      <span className="font-ticket text-lg font-medium tabular">{money(item.totalCents)}</span>
                      <span className="flex gap-5">
                        <Link href={`/loja/${item.storeSlug}`} className={link}>Ir à loja</Link>
                        <Link href={`/pedido/${item.token}`} className={cn(link, "text-accent")}>Acompanhar</Link>
                      </span>
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section aria-labelledby="enderecos">
          <h2 id="enderecos" className="mb-4 text-2xl font-bold">Endereços</h2>
          <Addresses list={addresses.map(({ id, label, street, complement }) => ({ id, label, street, complement }))} />
        </section>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <PageShell aside={<SignOut />}>
      <Suspense fallback={<div aria-busy className="mt-6 h-[32rem] animate-pulse rounded-card bg-wash" />}>
        <Content />
      </Suspense>
    </PageShell>
  );
}
