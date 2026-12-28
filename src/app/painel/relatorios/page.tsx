import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getPanel } from "@/components/painel/data";
import { type Bar, Columns } from "@/components/painel/reports/charts";
import { Loading, Locked, Page, Panel } from "@/components/painel/shared";
import { plans } from "@/config/brand";
import { money } from "@/domain/format";
import { cn } from "@/lib/cn";
import { getReport } from "@/server/queries";

export const metadata: Metadata = { title: "Relatórios" };

type Search = Promise<{ dias?: string }>;

export default function ReportsPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<Loading label="Calculando" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

const periods = [7, 30, 90] as const;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

async function Content({ searchParams }: { searchParams: Search }) {
  const { shop, store } = await getPanel("/painel/relatorios");
  if (!plans[shop.plan].modules.includes("relatorios"))
    return <Locked title="Relatórios" needs="profissional" what="Veja quanto vendeu, em que horas o movimento aperta e o que mais sai." />;
  const wanted = Number((await searchParams).dias);
  const days = periods.find((p) => p === wanted) ?? 7;
  const report = await getReport(shop.id, days, store.hours.timezone);

  const byDay: Bar[] = report.byDay.map((d) => {
    const date = new Date(`${d.day}T12:00:00Z`);
    const short = d.day.slice(8) + "/" + d.day.slice(5, 7);
    return {
      key: d.day,
      tick: short,
      label: `${date.toLocaleDateString("pt-BR", { weekday: "short", timeZone: "UTC" })} ${short}, ${plural(d.orders, "pedido", "pedidos")}`,
      value: d.revenueCents,
      text: money(d.revenueCents),
    };
  });
  const byHour: Bar[] = report.byHour.map((h) => ({ key: String(h.hour), tick: `${h.hour}h`, label: `das ${h.hour}h às ${(h.hour + 1) % 24}h`, value: h.orders, text: plural(h.orders, "pedido", "pedidos") }));
  const best = byDay.reduce((a, b) => (b.value > a.value ? b : a));
  const peak = byHour.reduce((a, b) => (b.value > a.value ? b : a));
  const most = report.topProducts[0]?.quantity ?? 0;

  const figures = [
    { term: "Faturamento", value: money(report.revenueCents) },
    { term: "Pedidos", value: String(report.orders) },
    { term: "Ticket médio", value: money(report.averageCents) },
    { term: "Cancelados", value: String(report.cancelled) },
  ];

  return (
    <Page
      title="Relatórios"
      lead={`Últimos ${days} dias, contando hoje. Pedidos cancelados não entram no faturamento.`}
      actions={
        <nav aria-label="Período" className="flex gap-1 rounded-control bg-wash p-1">
          {periods.map((p) => (
            <Link key={p} href={`/painel/relatorios?dias=${p}`} aria-current={p === days ? "page" : undefined} className={cn("flex min-h-11 items-center rounded-control px-4 text-sm font-semibold", p === days ? "bg-surface shadow-sm" : "text-muted")}>
              {p} dias
            </Link>
          ))}
        </nav>
      }
    >
      <dl className="grid grid-cols-2 overflow-hidden rounded-card border border-line bg-surface lg:grid-cols-4">
        {figures.map((f, i) => (
          <div key={f.term} className={cn("min-w-0 border-line p-4", i % 2 === 1 && "border-l", i > 1 && "border-t lg:border-t-0", i === 2 && "lg:border-l")}>
            <dt className="text-sm text-muted">{f.term}</dt>
            <dd className="font-display text-[22px] leading-tight font-extrabold break-words md:text-3xl">{f.value}</dd>
          </div>
        ))}
      </dl>
      {report.orders === 0 ? (
        <p className="mt-5 rounded-card border border-dashed border-line px-4 py-12 text-center text-muted">Nenhuma venda nesse período. Os gráficos aparecem com o primeiro pedido.</p>
      ) : (
        <div className="mt-5 grid gap-5">
          <Panel>
            <Columns key={`d${days}`} title="Faturamento por dia (R$)" axis="money" bars={byDay} summary={`Melhor dia: ${best.tick}, com ${best.text}.`} />
          </Panel>
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <Panel>
              <Columns key={`h${days}`} title="Pedidos por hora" axis="count" bars={byHour} summary={`Horário de pico: ${peak.label}, com ${peak.text}.`} />
            </Panel>
            <Panel title="Mais vendidos">
              <ol className="grid gap-3">
                {report.topProducts.map((p) => (
                  <li key={p.name}>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 font-semibold break-words">{p.name}</span>
                      <span className="tabular shrink-0 text-sm">
                        <strong>{p.quantity} un.</strong> <span className="text-muted">{money(p.revenueCents)}</span>
                      </span>
                    </div>
                    <div aria-hidden className="mt-1 h-2 rounded-r bg-accent" style={{ width: `${(p.quantity / most) * 100}%` }} />
                  </li>
                ))}
              </ol>
            </Panel>
          </div>
        </div>
      )}
    </Page>
  );
}
