import { Lock } from "lucide-react";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";
import { type PlanKey, plans } from "@/config/brand";
import { money } from "@/domain/format";
import { cn } from "@/lib/cn";

export function Page({ title, lead, actions, children, className }: { title: string; lead?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto w-full max-w-5xl px-4 pt-5 pb-10 md:px-8 md:pt-8", className)}>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-[28px] leading-tight font-extrabold md:text-4xl">{title}</h1>
          {lead && <p className="mt-1 max-w-xl text-muted">{lead}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  );
}

export function Panel({ title, hint, action, children, className }: { title?: string; hint?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("min-w-0 rounded-card border border-line bg-surface p-4 md:p-5", className)}>
      {title && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold">{title}</h2>
            {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Loading({ label = "Carregando" }: { label?: string }) {
  return (
    <div role="status" className="mx-auto w-full max-w-5xl animate-pulse px-4 pt-6 md:px-8 md:pt-9">
      <span className="sr-only">{label}</span>
      <div className="h-9 w-48 rounded-lg bg-wash" />
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 rounded-card bg-wash" />
        ))}
      </div>
    </div>
  );
}

/** Shown in place of a module the current plan does not include. */
export function Locked({ title, what, needs }: { title: string; what: string; needs: PlanKey }) {
  const plan = plans[needs];
  return (
    <Page title={title}>
      <div className="ticket-edge mx-auto max-w-md bg-copy-yellow px-6 py-10 text-center text-[#171a3b]">
        <Lock aria-hidden className="mx-auto size-8" />
        <h2 className="mt-3 text-2xl font-extrabold">Disponível no plano {plan.name}</h2>
        <p className="mt-2">{what}</p>
        <p className="mt-3 font-ticket text-lg">{money(plan.priceCents)} por mês, sem comissão</p>
        <p className="mt-1 text-sm">Para mudar de plano, fale com o suporte.</p>
        <ButtonLink href="/painel/ajustes#plano" variant="ink" className="mt-5">Ver meu plano</ButtonLink>
      </div>
    </Page>
  );
}
