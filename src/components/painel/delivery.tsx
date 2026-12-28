"use client";
import { Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, Switch, inputClass } from "@/components/ui/field";
import { money, parseMoney, paymentLabels } from "@/domain/format";
import { type Fulfillment, type Zone, paymentMethods } from "@/domain/types";
import { cn } from "@/lib/cn";
import { saveStore } from "@/server/actions/store";
import { moneyText, run } from "./run";
import { Page, Panel } from "./shared";
import { Confirm, IconButton, MoneyField } from "./ui";

type Draft = { name: string; fee: string; min: string; eta: string };
const blank: Draft = { name: "", fee: "", min: "", eta: "45" };
const draftOf = (z: Zone): Draft => ({ name: z.name, fee: moneyText(z.feeCents), min: z.minOrderCents ? moneyText(z.minOrderCents) : "", eta: String(z.etaMinutes) });

function read(d: Draft, id: string): { zone?: Zone; error?: string } {
  const feeCents = d.fee.trim() ? parseMoney(d.fee) : 0;
  const minOrderCents = d.min.trim() ? parseMoney(d.min) : 0;
  const etaMinutes = Number(d.eta);
  if (!d.name.trim()) return { error: "Informe o nome do bairro" };
  if (feeCents === null || minOrderCents === null) return { error: "Confira os valores, por exemplo 7,50" };
  if (!Number.isInteger(etaMinutes) || etaMinutes < 5 || etaMinutes > 240) return { error: "O tempo vai de 5 a 240 minutos" };
  return { zone: { id, name: d.name.trim(), feeCents, minOrderCents, etaMinutes } };
}

export function Delivery({ fulfillment, tablesAllowed }: { fulfillment: Fulfillment; tablesAllowed: boolean }) {
  const [current, setCurrent] = useOptimistic(fulfillment);
  const [saving, start] = useTransition();
  const [removing, setRemoving] = useState<Zone | null>(null);

  /** Always sends the whole object: saveStore replaces it. */
  const save = (change: Partial<Fulfillment>, message: string) =>
    new Promise<boolean>((done) => {
      const next = { ...current, ...change };
      start(async () => {
        setCurrent(next);
        done((await run(() => saveStore({ fulfillment: next }), message)).ok);
      });
    });

  return (
    <Page title="Entrega e pagamento" lead="O que o cliente pode escolher na hora de pedir. Cada mudança é salva na hora.">
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel title="Como você atende">
          <div className="grid gap-4">
            <Switch label="Entrega" hint="Você leva até o cliente" checked={current.delivery} disabled={saving} onChange={(delivery) => save({ delivery }, delivery ? "Entrega ligada" : "Entrega desligada")} />
            <Switch label="Retirada no balcão" checked={current.pickup} disabled={saving} onChange={(pickup) => save({ pickup }, pickup ? "Retirada ligada" : "Retirada desligada")} />
            {current.pickup && <Minutes label="Tempo para retirada (minutos)" value={current.pickupEtaMinutes} disabled={saving} onSave={(pickupEtaMinutes) => save({ pickupEtaMinutes }, "Tempo salvo")} />}
            <Switch label="Pedido na mesa" hint={tablesAllowed ? "O cliente pede pelo QR Code" : "Disponível no plano Completo"} checked={current.dineIn} disabled={saving || (!tablesAllowed && !current.dineIn)} onChange={(dineIn) => save({ dineIn }, dineIn ? "Pedido na mesa ligado" : "Pedido na mesa desligado")} />
            <Link href="/painel/mesas" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline underline-offset-2">Configurar mesas e QR Codes</Link>
          </div>
          {!current.delivery && !current.pickup && !current.dineIn && <p role="alert" className="mt-3 rounded-control bg-copy-pink px-3 py-2 text-sm font-semibold text-[#171a3b]">Nenhuma forma de atendimento ligada. O cliente não consegue pedir.</p>}
        </Panel>

        <Panel title="Pagamento" hint="Tudo é pago na entrega ou na retirada.">
          <fieldset className="grid grid-cols-2 gap-2">
            <legend className="sr-only">Formas de pagamento aceitas</legend>
            {paymentMethods.map((m) => {
              const on = current.payments.includes(m);
              return (
                <label key={m} className={cn("flex min-h-12 items-center gap-2.5 rounded-control border px-3 text-sm font-semibold", on ? "border-ink" : "border-line text-muted")}>
                  <input type="checkbox" className="size-4 accent-accent" checked={on} disabled={saving || (on && current.payments.length === 1)} onChange={() => save({ payments: on ? current.payments.filter((p) => p !== m) : paymentMethods.filter((p) => p === m || current.payments.includes(p)) }, "Pagamento atualizado")} />
                  {paymentLabels[m]}
                </label>
              );
            })}
          </fieldset>
          {current.payments.includes("pix") && <PixKey value={fulfillment.pixKey} disabled={saving} onSave={(pixKey) => save({ pixKey }, "Chave Pix salva")} />}
        </Panel>

        <Panel title="Bairros atendidos" hint="Taxa, pedido mínimo e tempo de entrega de cada bairro." className="lg:col-span-2">
          <NewZone disabled={saving || current.zones.length >= 100} onAdd={(zone) => save({ zones: [...current.zones, zone] }, `${zone.name} adicionado`)} existing={current.zones} />
          {!current.zones.length && (
            <p className="tear-line mt-4 pt-4 text-sm text-muted">Nenhum bairro cadastrado. {current.delivery && "Sem bairros, o cliente não consegue pedir entrega."}</p>
          )}
          <ul className="mt-2 divide-y divide-line">
            {current.zones.map((z) => (
              <ZoneRow
                key={`${z.id}:${z.name}:${z.feeCents}:${z.minOrderCents}:${z.etaMinutes}`}
                zone={z}
                disabled={saving}
                onSave={(zone) => save({ zones: current.zones.map((x) => (x.id === zone.id ? zone : x)) }, `${zone.name} salvo`)}
                onRemove={() => setRemoving(z)}
              />
            ))}
          </ul>
        </Panel>
      </div>
      <Confirm open={!!removing} title={`Excluir ${removing?.name ?? ""}?`} body="Clientes desse bairro não vão mais conseguir pedir entrega." action="Excluir bairro" onClose={() => setRemoving(null)} onConfirm={() => void save({ zones: current.zones.filter((z) => z.id !== removing!.id) }, "Bairro excluído")} />
    </Page>
  );
}

function ZoneFields({ draft, set, label }: { draft: Draft; set: (d: Draft) => void; label: string }) {
  return (
    <>
      <Field label="Bairro" value={draft.name} maxLength={80} placeholder="Ex.: Centro" onChange={(e) => set({ ...draft, name: e.target.value })} className="col-span-3 sm:col-span-1" aria-label={label} />
      <MoneyField label="Taxa" value={draft.fee} onChange={(fee) => set({ ...draft, fee })} />
      <MoneyField label="Mínimo" optional value={draft.min} onChange={(min) => set({ ...draft, min })} />
      <Field label="Minutos" inputMode="numeric" value={draft.eta} maxLength={3} onChange={(e) => set({ ...draft, eta: e.target.value.replace(/\D/g, "") })} />
    </>
  );
}

const zoneGrid = "grid grid-cols-3 items-end gap-2 sm:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto]";

function NewZone({ onAdd, disabled, existing }: { onAdd: (z: Zone) => Promise<boolean>; disabled: boolean; existing: Zone[] }) {
  const [draft, setDraft] = useState(blank);
  const [error, setError] = useState("");
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const { zone, error } = read(draft, crypto.randomUUID());
    if (!zone) return setError(error!);
    if (existing.some((z) => z.name.toLowerCase() === zone.name.toLowerCase())) return setError("Este bairro já está na lista");
    setError("");
    // Cleared at once so the next bairro can be typed; restored if saving fails.
    setDraft({ ...blank, eta: draft.eta });
    form.querySelector("input")?.focus();
    if (!(await onAdd(zone))) setDraft(draft);
  };
  return (
    <form onSubmit={submit} noValidate>
      <div className={zoneGrid}>
        <ZoneFields draft={draft} set={setDraft} label="Nome do novo bairro" />
        <Button type="submit" disabled={disabled} className="col-span-3 h-[46px] sm:col-span-1"><Plus aria-hidden className="size-4" /> Adicionar</Button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm font-medium text-bad">{error}</p>}
    </form>
  );
}

function ZoneRow({ zone, disabled, onSave, onRemove }: { zone: Zone; disabled: boolean; onSave: (z: Zone) => Promise<boolean>; onRemove: () => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(() => draftOf(zone));
  const [error, setError] = useState("");
  if (!editing)
    return (
      <li className="flex items-center gap-2 py-2">
        <button type="button" onClick={() => setEditing(true)} aria-label={`Editar ${zone.name}`} className="grid min-h-12 min-w-0 flex-1 rounded-control text-left hover:bg-wash sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-center">
          <span className="truncate font-semibold">{zone.name}</span>
          <span className="tabular text-sm text-muted">
            {zone.feeCents ? money(zone.feeCents) : "Grátis"} · {zone.etaMinutes} min{zone.minOrderCents > 0 && ` · mínimo ${money(zone.minOrderCents)}`}
          </span>
        </button>
        <Button variant="ghost" size="sm" className="h-11 text-accent max-sm:hidden" onClick={() => setEditing(true)}>Editar</Button>
        <IconButton label="Excluir bairro" disabled={disabled} onClick={onRemove}><Trash2 className="size-4" /></IconButton>
      </li>
    );
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = read(draft, zone.id);
    if (!result.zone) return setError(result.error!);
    if (await onSave(result.zone)) setEditing(false);
  };
  return (
    <li className="py-3">
      <form onSubmit={submit} noValidate>
        <div className={zoneGrid}>
          <ZoneFields draft={draft} set={setDraft} label={`Nome do bairro ${zone.name}`} />
          <div className="col-span-3 flex justify-end gap-1 sm:col-span-1">
            <Button variant="ghost" onClick={() => { setDraft(draftOf(zone)); setEditing(false); }}>Cancelar</Button>
            <Button type="submit" variant="ink" loading={disabled}>Salvar</Button>
          </div>
        </div>
        {error && <p role="alert" className="mt-2 text-sm font-medium text-bad">{error}</p>}
      </form>
    </li>
  );
}

function Minutes({ label, value, disabled, onSave }: { label: string; value: number; disabled: boolean; onSave: (v: number) => void }) {
  const [text, setText] = useState(String(value));
  const n = Number(text);
  const valid = Number.isInteger(n) && n >= 5 && n <= 240;
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); if (valid) onSave(n); }} className="flex items-end gap-2">
      <Field label={label} inputMode="numeric" maxLength={3} value={text} error={valid ? undefined : "De 5 a 240 minutos"} onChange={(e) => setText(e.target.value.replace(/\D/g, ""))} className="min-w-0 flex-1" />
      {valid && n !== value && <Button type="submit" variant="ink" className="h-[46px]" disabled={disabled}>Salvar</Button>}
    </form>
  );
}

function PixKey({ value, disabled, onSave }: { value: string; disabled: boolean; onSave: (v: string) => void }) {
  const [text, setText] = useState(value);
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave(text.trim()); }} className="mt-4 grid gap-2">
      <label htmlFor="pix" className="text-sm font-semibold">Chave Pix</label>
      <div className="flex gap-2">
        <input id="pix" maxLength={120} value={text} placeholder="CPF, CNPJ, telefone, e-mail ou chave aleatória" onChange={(e) => setText(e.target.value)} className={cn(inputClass, "min-w-0")} />
        {text.trim() !== value && <Button type="submit" variant="ink" className="h-[46px]" disabled={disabled}>Salvar</Button>}
      </div>
      <p className="text-sm text-muted">Mostrada ao cliente que escolher pagar com Pix.</p>
    </form>
  );
}
