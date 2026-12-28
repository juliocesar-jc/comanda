"use client";
import { Minus, Plus, Printer } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Switch, inputClass } from "@/components/ui/field";
import type { Fulfillment } from "@/domain/types";
import { cn } from "@/lib/cn";
import { saveStore } from "@/server/actions/store";
import { qrMatrix, qrPath } from "./qr";
import { run } from "./run";
import { Page, Panel } from "./shared";
import { IconButton } from "./ui";

function Card({ url, table, storeName }: { url: string; table: number; storeName: string }) {
  const matrix = qrMatrix(url);
  const size = matrix.length + 8;
  return (
    <div className="qr-card flex break-inside-avoid flex-col items-center rounded-card border border-line bg-white px-3 py-4 text-center text-[#171a3b]">
      <p className="w-full truncate text-sm font-bold">{storeName}</p>
      <p className="font-ticket text-3xl font-medium tracking-tighter">Mesa {table}</p>
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`QR Code da mesa ${table}`} shapeRendering="crispEdges" className="mt-1 w-full max-w-44">
        <rect width={size} height={size} fill="#fff" />
        <path d={qrPath(matrix)} fill="#000" />
      </svg>
      <p className="text-sm font-semibold">Aponte a câmera e peça</p>
    </div>
  );
}

const noop = () => () => {};

export function Tables({ fulfillment, baseUrl, storeName }: { fulfillment: Fulfillment; baseUrl: string; storeName: string }) {
  const [count, setCount] = useState(String(fulfillment.tables || ""));
  const [saving, setSaving] = useState(false);
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const n = Number(count || 0);
  const valid = Number.isInteger(n) && n >= 0 && n <= 200;
  const tables = Array.from({ length: fulfillment.tables }, (_, i) => i + 1);
  const save = async (change: Partial<Fulfillment>, message: string) => {
    setSaving(true);
    await run(() => saveStore({ fulfillment: { ...fulfillment, ...change } }), message);
    setSaving(false);
  };
  const cards = tables.map((t) => <Card key={t} table={t} storeName={storeName} url={`${baseUrl}?mesa=${t}`} />);

  return (
    <Page
      title="Mesas"
      lead="Cada mesa tem um QR Code. O cliente aponta a câmera, escolhe e o pedido chega com o número da mesa."
      actions={tables.length > 0 && <Button onClick={() => window.print()}><Printer aria-hidden className="size-4" /> Imprimir QR Codes</Button>}
    >
      <Panel className="mb-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <form noValidate onSubmit={(e) => { e.preventDefault(); if (valid) void save({ tables: n }, "Mesas salvas"); }} className="grid content-start gap-1.5">
            <label htmlFor="tables" className="text-sm font-semibold">Quantas mesas você tem?</label>
            <div className="flex gap-1.5">
              <IconButton label="Menos uma mesa" className="border border-line" disabled={n <= 0} onClick={() => setCount(String(n - 1))}><Minus className="size-4" /></IconButton>
              <input id="tables" inputMode="numeric" maxLength={3} value={count} placeholder="0" onChange={(e) => setCount(e.target.value.replace(/\D/g, ""))} aria-invalid={!valid || undefined} className={cn(inputClass, "h-11 w-20! text-center font-ticket")} />
              <IconButton label="Mais uma mesa" className="border border-line" disabled={n >= 200} onClick={() => setCount(String(n + 1))}><Plus className="size-4" /></IconButton>
              {n !== fulfillment.tables && valid && <Button type="submit" variant="ink" loading={saving}>Salvar</Button>}
            </div>
            {!valid && <p role="alert" className="text-sm font-medium text-bad">No máximo 200 mesas</p>}
          </form>
          <Switch label="Aceitar pedidos na mesa" hint={fulfillment.dineIn ? "Os QR Codes estão funcionando" : "Ligue antes de colocar os QR Codes nas mesas"} checked={fulfillment.dineIn} disabled={saving} onChange={(dineIn) => save({ dineIn }, dineIn ? "Pedido na mesa ligado" : "Pedido na mesa desligado")} />
        </div>
      </Panel>
      {tables.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{cards}</div>
      ) : (
        <p className="rounded-card border border-dashed border-line px-4 py-10 text-center text-muted">Informe quantas mesas você tem para gerar os QR Codes.</p>
      )}
      {mounted && createPortal(
        <div id="qr-print">
          <style>{`#qr-print{display:none} @media print{@page{size:A4;margin:10mm}html,body{background:#fff!important;min-height:0!important}body>*:not(#qr-print){display:none!important}#qr-print{display:grid;grid-template-columns:repeat(3,1fr);gap:5mm}#qr-print .qr-card{border:1px dashed #888;print-color-adjust:exact}}`}</style>
          {cards}
        </div>,
        document.body,
      )}
    </Page>
  );
}
