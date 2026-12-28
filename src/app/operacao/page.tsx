import type { Metadata } from "next";
import { Suspense } from "react";
import { Operator, type StoreRow } from "@/components/conta/operator";
import { PageShell } from "@/components/conta/shell";
import { SignOut } from "@/components/conta/sign-out";
import { requireAdmin, tenantAccess } from "@/server/auth";
import { listTenants } from "@/server/queries";

export const metadata: Metadata = { title: "Operação", robots: { index: false, follow: false } };

const day = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" });

async function Content() {
  await requireAdmin();
  const rows: StoreRow[] = (await listTenants()).map(({ tenant, ownerName, ownerEmail, orders, revenueCents }) => ({
    id: tenant.id,
    name: tenant.name,
    slug: tenant.slug,
    plan: tenant.plan,
    status: tenant.status,
    trialEnd: day.format(tenant.trialEndsAt),
    access: tenantAccess(tenant).label,
    ownerName,
    ownerEmail,
    orders,
    revenueCents,
  }));
  return <Operator rows={rows} />;
}

export default function Page() {
  return (
    <PageShell wide aside={<SignOut />}>
      <h1 className="pt-6 text-4xl font-extrabold sm:text-5xl">Operação</h1>
      <p className="mt-1 text-muted">Lojas, planos e assinaturas.</p>
      <Suspense fallback={<div aria-busy className="mt-8 h-96 animate-pulse rounded-card bg-wash" />}>
        <Content />
      </Suspense>
    </PageShell>
  );
}
