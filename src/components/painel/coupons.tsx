"use client";
import { Plus, Trash2 } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, Switch } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { money, parseMoney } from "@/domain/format";
import { couponInput } from "@/domain/types";
import { cn } from "@/lib/cn";
import { deleteCoupon, saveCoupon } from "@/server/actions/store";
import type { Coupon } from "@/server/db/schema";
import { moneyText, run } from "./run";
import { Page } from "./shared";
import { Confirm, IconButton, MoneyField, Segmented, Toggle } from "./ui";

const zone = "America/Sao_Paulo";
const dayInput = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(d);
const dayText = (d: Date) => new Intl.DateTimeFormat("pt-BR", { timeZone: zone, day: "2-digit", month: "2-digit", year: "numeric" }).format(d);

const benefit = (c: Pick<Coupon, "kind" | "value">) => (c.kind === "frete" ? "Entrega grátis" : c.kind === "valor" ? `${money(c.value)} de desconto` : `${c.value}% de desconto`);

/** The fields the server accepts, taken from a saved coupon. */
const inputOf = (c: Coupon) => ({ code: c.code, kind: c.kind, value: c.value, minOrderCents: c.minOrderCents, maxUses: c.maxUses, expiresAt: c.expiresAt, active: c.active });

export function Coupons({ coupons: saved, now }: { coupons: Coupon[]; now: number }) {
  const [coupons, apply] = useOptimistic(saved, (list, c: { id: string; active: boolean }) => list.map((x) => (x.id === c.id ? { ...x, active: c.active } : x)));
  const [, start] = useTransition();
  const [editing, setEditing] = useState<Coupon | "novo" | null>(null);
  const [removing, setRemoving] = useState<Coupon | null>(null);

  const state = (c: Coupon) =>
    !c.active ? "Desligado" : c.expiresAt && c.expiresAt.getTime() <= now ? "Vencido" : c.maxUses !== null && c.uses >= c.maxUses ? "Esgotado" : "Valendo";

  return (
    <Page title="Cupons" lead="Um código que o cliente digita ao fechar o pedido." actions={<Button onClick={() => setEditing("novo")}><Plus aria-hidden className="size-4" /> Novo cupom</Button>}>
      {!coupons.length ? (
        <div className="ticket-edge mx-auto max-w-md bg-copy-pink px-6 py-10 text-center text-[#171a3b]">
          <p aria-hidden className="font-ticket text-3xl">VOLTE10</p>
          <h2 className="mt-3 text-2xl font-extrabold">Crie seu primeiro cupom</h2>
          <p className="mt-2">Bom para trazer o cliente de volta ou movimentar um dia fraco.</p>
          <Button variant="ink" size="lg" className="mt-5" onClick={() => setEditing("novo")}>Criar cupom</Button>
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {coupons.map((c) => {
            const status = state(c);
            return (
              <li key={c.id} className="flex min-w-0 overflow-hidden rounded-card border border-line bg-surface">
                <div aria-hidden className={cn("w-3 shrink-0", status === "Valendo" ? "bg-copy-pink" : "bg-wash")} />
                <div className="min-w-0 flex-1 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-ticket text-2xl leading-tight font-medium">{c.code}</p>
                      <p className="font-semibold">{benefit(c)}</p>
                    </div>
                    <Toggle label={`Cupom ${c.code} ligado`} checked={c.active} onChange={(active) => start(async () => { apply({ id: c.id, active }); await run(() => saveCoupon(c.id, { ...inputOf(c), active }), active ? "Cupom ligado" : "Cupom desligado"); })} />
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {[c.minOrderCents ? `Pedido a partir de ${money(c.minOrderCents)}` : "Sem valor mínimo", c.expiresAt ? `até ${dayText(c.expiresAt)}` : "sem validade"].join(", ")}
                  </p>
                  <div className="tear-line mt-3 flex items-center justify-between gap-2 pt-2">
                    <p className="text-sm">
                      <span className={cn("font-bold", status === "Valendo" ? "text-good" : "text-muted")}>{status}</span>
                      <span className="tabular">. {c.uses}{c.maxUses !== null && ` de ${c.maxUses}`} {c.uses === 1 && c.maxUses === null ? "uso" : "usos"}</span>
                    </p>
                    <span className="flex">
                      <Button variant="ghost" className="text-accent" onClick={() => setEditing(c)}>Editar</Button>
                      <IconButton label="Excluir cupom" onClick={() => setRemoving(c)}><Trash2 className="size-4" /></IconButton>
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {editing && <CouponForm coupon={editing === "novo" ? null : editing} onClose={() => setEditing(null)} />}
      <Confirm open={!!removing} title={`Excluir o cupom ${removing?.code ?? ""}?`} body="Quem tiver o código não vai mais conseguir usar." action="Excluir cupom" onClose={() => setRemoving(null)} onConfirm={() => { const id = removing!.id; void run(() => deleteCoupon(id), "Cupom excluído"); }} />
    </Page>
  );
}

function CouponForm({ coupon, onClose }: { coupon: Coupon | null; onClose: () => void }) {
  const [d, setD] = useState({
    code: coupon?.code ?? "",
    kind: coupon?.kind ?? ("percentual" as Coupon["kind"]),
    percent: coupon?.kind === "percentual" ? String(coupon.value) : "10",
    amount: coupon?.kind === "valor" ? moneyText(coupon.value) : "",
    min: coupon?.minOrderCents ? moneyText(coupon.minOrderCents) : "",
    maxUses: coupon?.maxUses ? String(coupon.maxUses) : "",
    until: coupon?.expiresAt ? dayInput(coupon.expiresAt) : "",
    active: coupon?.active ?? true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (change: Partial<typeof d>) => setD((x) => ({ ...x, ...change }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found: Record<string, string> = {};
    const amount = parseMoney(d.amount);
    const min = d.min.trim() ? parseMoney(d.min) : 0;
    if (d.kind === "valor" && !amount) found.value = "Informe o valor do desconto";
    if (min === null) found.minOrderCents = "Confira o valor";
    const raw = {
      code: d.code,
      kind: d.kind,
      value: d.kind === "percentual" ? Number(d.percent) : d.kind === "valor" ? (amount ?? 0) : 0,
      minOrderCents: min ?? 0,
      maxUses: d.maxUses ? Number(d.maxUses) : null,
      // Valid through the end of the chosen day, Brasília time.
      expiresAt: d.until ? new Date(`${d.until}T23:59:59-03:00`) : null,
      active: d.active,
    };
    const parsed = couponInput.safeParse(raw);
    if (!parsed.success) for (const i of parsed.error.issues) found[String(i.path[0])] ??= i.path[0] === "maxUses" ? "Pelo menos 1 uso" : i.message;
    if (coupon && raw.maxUses !== null && raw.maxUses < coupon.uses) found.maxUses = `Este cupom já foi usado ${coupon.uses} vezes`;
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    const result = await run(() => saveCoupon(coupon?.id ?? null, raw), coupon ? "Cupom salvo" : "Cupom criado");
    setBusy(false);
    if (result.ok) onClose();
    else setErrors(result.fields ?? {});
  };

  return (
    <Sheet open onClose={onClose} title={coupon ? "Editar cupom" : "Novo cupom"}>
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <Field label="Código" value={d.code} maxLength={24} autoCapitalize="characters" spellCheck={false} placeholder="Ex.: VOLTE10" error={errors.code} hint="Letras e números, sem espaço" onChange={(e) => set({ code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })} />
        <Segmented label="Tipo de desconto" value={d.kind} onChange={(kind) => set({ kind })} options={[{ value: "percentual", label: "Porcentagem" }, { value: "valor", label: "Valor em R$" }, { value: "frete", label: "Entrega grátis" }]} />
        {d.kind === "percentual" && <Field label="Desconto (%)" inputMode="numeric" maxLength={3} value={d.percent} error={errors.value} onChange={(e) => set({ percent: e.target.value.replace(/\D/g, "") })} />}
        {d.kind === "valor" && <MoneyField label="Desconto" value={d.amount} error={errors.value} onChange={(amount) => set({ amount })} />}
        <MoneyField label="Pedido mínimo" optional value={d.min} error={errors.minOrderCents} onChange={(min) => set({ min })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Limite de usos" inputMode="numeric" maxLength={6} placeholder="Sem limite" value={d.maxUses} error={errors.maxUses} onChange={(e) => set({ maxUses: e.target.value.replace(/\D/g, "") })} />
          <Field label="Vale até" type="date" value={d.until} error={errors.expiresAt} hint="Vazio: não vence" onChange={(e) => set({ until: e.target.value })} />
        </div>
        <Switch label="Cupom ligado" checked={d.active} onChange={(active) => set({ active })} />
        <Button type="submit" size="lg" loading={busy}>Salvar cupom</Button>
      </form>
    </Sheet>
  );
}
