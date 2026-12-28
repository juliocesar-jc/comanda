"use client";
import { MapPin, MessageCircle, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { modeLabels, money, nextStatuses, paymentLabels, phone, statusLabels } from "@/domain/format";
import type { OrderStatus } from "@/domain/types";
import { cn } from "@/lib/cn";
import type { BoardOrder } from "./types";

export const orderNumber = (n: number) => `#${String(n).padStart(3, "0")}`;

export function elapsed(order: BoardOrder, now: number) {
  const minutes = Math.max(0, Math.floor((now - Date.parse(order.createdAt)) / 60_000));
  const text = minutes < 60 ? `${minutes} min` : minutes < 1440 ? `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}` : `${Math.floor(minutes / 1440)} d`;
  const open = order.status !== "concluido" && order.status !== "cancelado";
  return { text, late: open && !!order.etaMinutes && minutes > order.etaMinutes };
}

function advanceLabel(order: BoardOrder, to: OrderStatus) {
  if (to === "preparando") return "Aceitar e preparar";
  if (to === "pronto") return "Marcar como pronto";
  if (to === "em_entrega") return "Saiu para entrega";
  if (order.status === "em_entrega") return "Entrega concluída";
  return order.mode === "mesa" ? "Servido na mesa" : "Cliente retirou";
}

const modeTone = { entrega: "bg-ink text-paper", retirada: "bg-copy-pink text-[#171a3b]", mesa: "bg-copy-yellow text-[#171a3b]" };

export function Ticket({ order, now, onAdvance, onCancel, onPrint }: { order: BoardOrder; now: number; onAdvance: (order: BoardOrder, to: OrderStatus) => void; onCancel: (order: BoardOrder) => void; onPrint: (order: BoardOrder) => void }) {
  const time = elapsed(order, now);
  const next = nextStatuses(order.status, order.mode).find((s) => s !== "cancelado");
  const cancellable = nextStatuses(order.status, order.mode).includes("cancelado");
  const address = [order.address, order.zoneName].filter(Boolean).join(", ");
  const firstName = order.customerName.split(" ")[0];
  return (
    <article aria-label={`Pedido ${order.number} de ${order.customerName}`} className="animate-[rise_.3s] [filter:drop-shadow(0_1px_1px_rgb(23_26_59/0.12))_drop-shadow(0_6px_14px_rgb(23_26_59/0.08))]">
      <div className="ticket-edge bg-surface px-4 pt-5 pb-5">
        <header className="flex items-start justify-between gap-2">
          <h3 className="font-ticket text-[40px] leading-none font-medium tracking-tighter">{orderNumber(order.number)}</h3>
          <div className="text-right">
            <p className={cn("tabular font-ticket text-lg leading-tight", time.late && "font-medium text-warn")}>{time.text}</p>
            {time.late && <p className="text-xs font-bold text-warn">Atrasado</p>}
          </div>
        </header>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <span className={cn("rounded px-2 py-0.5 text-sm font-bold", modeTone[order.mode])}>
            {order.mode === "mesa" ? `Mesa ${order.tableNumber}` : modeLabels[order.mode]}
          </span>
          <span className="min-w-0 truncate font-semibold">{order.customerName}</span>
        </div>

        <ul className="tear-line mt-3 grid gap-2.5 pt-3">
          {order.lines.map((line, i) => (
            <li key={i} className="grid grid-cols-[2.25rem_1fr] gap-x-1">
              <span className="font-ticket text-lg leading-snug font-medium">{line.quantity}×</span>
              <div className="min-w-0">
                <p className="leading-snug font-bold break-words">{line.name}</p>
                {line.options.map((o, j) => (
                  <p key={j} className="text-sm leading-snug break-words">+ {o.name}</p>
                ))}
                {line.note && <p className="mt-1 rounded bg-copy-yellow px-2 py-1 text-sm font-bold break-words text-[#171a3b]">Obs: {line.note}</p>}
              </div>
            </li>
          ))}
        </ul>
        {order.note && <p className="mt-3 rounded bg-copy-pink px-2.5 py-1.5 text-sm font-bold break-words text-[#171a3b]">Recado: {order.note}</p>}

        <dl className="tear-line tabular mt-3 grid gap-0.5 pt-3 font-ticket text-sm">
          {(order.deliveryCents > 0 || order.discountCents > 0) && (
            <>
              <Row term="Itens" value={money(order.subtotalCents)} />
              {order.deliveryCents > 0 && <Row term="Entrega" value={money(order.deliveryCents)} />}
              {order.discountCents > 0 && <Row term={`Desconto ${order.couponCode ?? ""}`} value={`- ${money(order.discountCents)}`} />}
            </>
          )}
          <Row term="Total" value={money(order.totalCents)} strong />
          <Row term="Pagamento" value={paymentLabels[order.payment]} />
          {order.changeForCents != null && order.changeForCents > order.totalCents && (
            <div className="mt-1 rounded border border-dashed border-ink/40 px-2 py-1">
              <Row term={`Troco para ${money(order.changeForCents)}`} value={`levar ${money(order.changeForCents - order.totalCents)}`} strong />
            </div>
          )}
        </dl>

        {order.mode === "entrega" && (
          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer" className="mt-3 flex min-h-11 items-start gap-2 text-sm">
            <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
            <span className="min-w-0 break-words">
              <span className="font-semibold underline decoration-line underline-offset-2">{address}</span>
              {order.addressComplement && <span className="block text-muted">{order.addressComplement}</span>}
            </span>
          </a>
        )}
        <div className="mt-2 grid grid-cols-[1fr_auto] gap-2">
          <a href={`https://wa.me/55${order.customerPhone}?text=${encodeURIComponent(`Olá, ${firstName}! Sobre o seu pedido ${orderNumber(order.number)}:`)}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp de ${order.customerName}, ${phone(order.customerPhone)}`} className="flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-control border border-line px-2 text-sm font-semibold hover:border-ink/40">
            <MessageCircle aria-hidden className="size-4 shrink-0 text-good" />
            <span className="truncate">WhatsApp</span>
          </a>
          <button type="button" onClick={() => onPrint(order)} className="flex min-h-11 items-center gap-2 rounded-control border border-line px-3 text-sm font-semibold hover:border-ink/40">
            <Printer aria-hidden className="size-4" /> Imprimir
          </button>
        </div>

        {next ? (
          <Button size="lg" className="mt-3 w-full" onClick={() => onAdvance(order, next)}>{advanceLabel(order, next)}</Button>
        ) : (
          <p className={cn("mt-3 text-center text-sm font-bold", order.status === "cancelado" ? "text-bad" : "text-good")}>{statusLabels[order.status]}</p>
        )}
        {cancellable && (
          <button type="button" onClick={() => onCancel(order)} className="mx-auto mt-1 block min-h-11 px-4 text-sm font-semibold text-muted underline-offset-2 hover:text-bad hover:underline">
            Cancelar pedido
          </button>
        )}
      </div>
    </article>
  );
}

function Row({ term, value, strong }: { term: string; value: string; strong?: boolean }) {
  return (
    <div className={cn("flex justify-between gap-3", strong && "text-base font-medium")}>
      <dt>{term}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}
