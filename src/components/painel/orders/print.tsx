"use client";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { modeLabels, money, paymentLabels, phone } from "@/domain/format";
import { orderNumber } from "./ticket";
import type { BoardOrder } from "./types";

/** An 80mm thermal receipt, mounted outside the app so only it reaches the printer. */
export function Receipt({ order, storeName, onDone }: { order: BoardOrder; storeName: string; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLStyleElement>(null);
  useEffect(() => {
    // Page as long as the receipt, so a roll printer does not feed blank paper.
    const height = Math.ceil((ref.current!.scrollHeight * 25.4) / 96) + 8;
    page.current!.textContent = `@page { size: 80mm ${height}mm; margin: 0 }`;
    window.addEventListener("afterprint", onDone, { once: true });
    const timer = setTimeout(() => window.print(), 60);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("afterprint", onDone);
    };
  }, [order.id, onDone]);
  const rule = <hr style={{ border: 0, borderTop: "1px dashed #000", margin: "6px 0" }} />;
  return createPortal(
    <div id="receipt">
      <style>{`#receipt{position:absolute;left:-200vw;top:0} @media print{html,body{background:#fff!important;min-height:0!important}body>*:not(#receipt){display:none!important}#receipt{position:static}}`}</style>
      <style ref={page} />
      <div ref={ref} style={{ width: "72mm", padding: "3mm 4mm", color: "#000", background: "#fff", fontFamily: "var(--font-mono-face), monospace", fontSize: 13, lineHeight: 1.35, overflowWrap: "anywhere" }}>
        <p style={{ textAlign: "center", fontWeight: 700 }}>{storeName}</p>
        <p style={{ textAlign: "center", fontSize: 34, fontWeight: 700, lineHeight: 1.1 }}>{orderNumber(order.number)}</p>
        <p style={{ textAlign: "center" }}>{new Date(order.createdAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</p>
        <p style={{ textAlign: "center", fontSize: 17, fontWeight: 700 }}>{order.mode === "mesa" ? `MESA ${order.tableNumber}` : modeLabels[order.mode].toUpperCase()}</p>
        {rule}
        {order.lines.map((l, i) => (
          <div key={i} style={{ marginBottom: 5 }}>
            <p style={{ fontWeight: 700, fontSize: 15 }}>{l.quantity}x {l.name}</p>
            {l.options.map((o, j) => <p key={j} style={{ paddingLeft: 16 }}>+ {o.name}</p>)}
            {l.note && <p style={{ paddingLeft: 16, fontWeight: 700 }}>OBS: {l.note}</p>}
            <p style={{ textAlign: "right" }}>{money(l.totalCents)}</p>
          </div>
        ))}
        {order.note && <p style={{ fontWeight: 700 }}>RECADO: {order.note}</p>}
        {rule}
        {order.deliveryCents > 0 && <p>Entrega: {money(order.deliveryCents)}</p>}
        {order.discountCents > 0 && <p>Desconto: - {money(order.discountCents)}</p>}
        <p style={{ fontSize: 17, fontWeight: 700 }}>TOTAL: {money(order.totalCents)}</p>
        <p>Pagamento na entrega: {paymentLabels[order.payment]}</p>
        {order.changeForCents != null && order.changeForCents > order.totalCents && (
          <p style={{ fontWeight: 700 }}>Troco para {money(order.changeForCents)}: levar {money(order.changeForCents - order.totalCents)}</p>
        )}
        {rule}
        <p style={{ fontWeight: 700 }}>{order.customerName}</p>
        <p>{phone(order.customerPhone)}</p>
        {order.mode === "entrega" && <p>{[order.address, order.addressComplement, order.zoneName].filter(Boolean).join(", ")}</p>}
      </div>
    </div>,
    document.body,
  );
}
