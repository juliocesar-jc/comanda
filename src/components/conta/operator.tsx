"use client";
import { ExternalLink, Search } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { type PlanKey, planKeys, plans } from "@/config/brand";
import { money } from "@/domain/format";
import { cn } from "@/lib/cn";
import { setSubscription } from "@/server/actions/store";

type Status = "teste" | "ativa" | "suspensa";
export type StoreRow = {
  id: string;
  name: string;
  slug: string;
  ownerName: string;
  ownerEmail: string;
  plan: PlanKey;
  status: Status;
  trialEnd: string;
  access: string;
  orders: number;
  revenueCents: number;
};

const statusNames: Record<Status, string> = { teste: "Em teste", ativa: "Ativa", suspensa: "Suspensa" };
const fold = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function Operator({ rows }: { rows: StoreRow[] }) {
  const [search, setSearch] = useState("");
  const [suspending, setSuspending] = useState<StoreRow | null>(null);
  const [pending, start] = useTransition();

  const needle = fold(search.trim());
  const visible = rows.filter((r) => fold(`${r.name} ${r.slug} ${r.ownerName} ${r.ownerEmail}`).includes(needle));
  const active = rows.filter((r) => r.status === "ativa");
  const totals = [
    ["Receita mensal", money(active.reduce((sum, r) => sum + plans[r.plan].priceCents, 0))],
    ["Lojas", String(rows.length)],
    ["Ativas", String(active.length)],
    ["Em teste", String(rows.filter((r) => r.status === "teste").length)],
    ["Suspensas", String(rows.filter((r) => r.status === "suspensa").length)],
    ["Pedidos nas lojas", String(rows.reduce((sum, r) => sum + r.orders, 0))],
  ];

  const change = (row: StoreRow, patch: { plan?: PlanKey; status?: Status }) =>
    start(async () => {
      const result = await setSubscription({ tenantId: row.id, plan: row.plan, status: row.status, ...patch });
      toast(result.ok ? `${row.name} atualizada` : result.error, result.ok ? "good" : "bad");
      setSuspending(null);
    });

  return (
    <>
      <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-3 lg:grid-cols-6">
        {totals.map(([label, value], i) => (
          <div key={label} className={cn("p-4", i === 0 ? "bg-copy-yellow" : "bg-surface")}>
            <dt className="text-sm font-medium">{label}</dt>
            <dd className="mt-1 font-display text-2xl font-extrabold tabular">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-sm text-muted">A receita mensal soma só as assinaturas ativas.</p>

      <div className="relative mt-8 max-w-md">
        <Search aria-hidden className="absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted" />
        <input type="search" aria-label="Buscar loja ou dono" placeholder="Buscar loja ou dono" value={search} onChange={(e) => setSearch(e.target.value)} className={cn(inputClass, "pl-11")} />
      </div>

      {visible.length === 0 ? (
        <p className="mt-8 text-muted">{rows.length ? "Nenhuma loja com essa busca." : "Nenhuma loja cadastrada ainda."}</p>
      ) : (
        <ul className="mt-5 grid gap-3">
          {visible.map((row) => (
            <li key={row.id} className="grid gap-4 rounded-card border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-[1.5fr_1.5fr_1fr_1fr] lg:items-center">
              <div className="min-w-0">
                <h2 className="text-lg font-bold break-words">{row.name}</h2>
                <Link href={`/loja/${row.slug}`} className="inline-flex min-h-11 items-center gap-1.5 font-ticket text-sm text-accent underline-offset-4 hover:underline">
                  /loja/{row.slug} <ExternalLink aria-hidden className="size-3.5" />
                </Link>
                <p className="text-sm break-words text-muted">{row.ownerName}, {row.ownerEmail}</p>
              </div>
              <div className="text-sm">
                <p className={cn("font-semibold", row.status === "suspensa" && "text-bad", row.status === "ativa" && "text-good")}>{row.access}</p>
                <p className="text-muted">Fim do teste: {row.trialEnd}</p>
                <p className="mt-1 font-ticket tabular">{row.orders} {row.orders === 1 ? "pedido" : "pedidos"}, {money(row.revenueCents)}</p>
              </div>
              <label className="grid gap-1 text-sm font-semibold">
                Plano
                <select aria-label={`Plano de ${row.name}`} value={row.plan} disabled={pending} onChange={(e) => change(row, { plan: e.target.value as PlanKey })} className={cn(inputClass, "h-11 py-0 font-normal")}>
                  {planKeys.map((key) => (
                    <option key={key} value={key}>{plans[key].name}</option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-semibold">
                Situação
                <select
                  aria-label={`Situação de ${row.name}`}
                  value={row.status}
                  disabled={pending}
                  onChange={(e) => {
                    const status = e.target.value as Status;
                    if (status === "suspensa") setSuspending(row);
                    else change(row, { status });
                  }}
                  className={cn(inputClass, "h-11 py-0 font-normal")}
                >
                  {Object.entries(statusNames).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
            </li>
          ))}
        </ul>
      )}

      <Sheet
        open={suspending !== null}
        onClose={() => setSuspending(null)}
        title="Suspender loja"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSuspending(null)}>Voltar</Button>
            <Button className="bg-bad text-white" loading={pending} onClick={() => suspending && change(suspending, { status: "suspensa" })}>Suspender</Button>
          </div>
        }
      >
        <p>
          <strong>{suspending?.name}</strong> para de receber pedidos na hora. O cardápio e o histórico continuam guardados, e você pode reativar quando quiser.
        </p>
      </Sheet>
    </>
  );
}
