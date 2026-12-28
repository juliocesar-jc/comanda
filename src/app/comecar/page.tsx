import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Onboarding } from "@/components/conta/onboarding";
import { PageShell } from "@/components/conta/shell";
import { SignOut } from "@/components/conta/sign-out";
import { brand } from "@/config/brand";
import { currentTenant, requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Criar loja", robots: { index: false } };

async function Content() {
  await requireUser("/comecar");
  if (await currentTenant()) redirect("/painel");
  return <Onboarding host={new URL(brand.url).host} />;
}

export default function Page() {
  return (
    <PageShell aside={<SignOut />}>
      <div className="pt-6">
        <Suspense fallback={<div aria-busy className="h-[32rem] animate-pulse rounded-card bg-wash" />}>
          <Content />
        </Suspense>
      </div>
    </PageShell>
  );
}
