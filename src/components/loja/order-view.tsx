import { Check, MessageCircle } from "lucide-react";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { money, paymentLabels } from "@/domain/format";
import type { FulfillmentMode, OrderStatus, Store } from "@/domain/types";
import { cn } from "@/lib/cn";
import { themeStyle } from "@/lib/theme";
import type { TrackedOrder } from "@/server/queries";
import { OrderPoller } from "./order-poller";
import { Leader } from "./ticket-row";

type Step = [OrderStatus, string];
const start: Step[] = [["novo", "Pedido recebido"], ["preparando", "Em preparo"]];
const steps: Record<FulfillmentMode, Step[]> = {
  entrega: [...start, ["pronto", "Pronto para sair"], ["em_entrega", "Saiu para entrega"], ["concluido", "Entregue"]],
  retirada: [...start, ["pronto", "Pronto para retirar"], ["concluido", "Retirado"]],
  mesa: [...start, ["pronto", "Pronto"], ["concluido", "Servido na mesa"]],
};

const headline: Record<OrderStatus, string> = {
  novo: "A casa recebeu seu pedido",
  preparando: "Está no fogo",
  pronto: "Está pronto",
  em_entrega: "Está a caminho",
  concluido: "Bom apetite",
  cancelado: "Pedido cancelado",
};

export function OrderView({ order, store }: { order: TrackedOrder; store: Store | undefined }) {
  const whatsapp = store?.contact.whatsapp.replace(/\D/g, "") ?? "";
  const timeZone = store?.hours.timezone ?? "America/Sao_Paulo";
  const clock = (date: Date) => new Intl.DateTimeFormat("pt-BR", { timeZone, hour: "2-digit", minute: "2-digit" }).format(date);

  const cancelled = order.status === "cancelado";
  const open = !cancelled && order.status !== "concluido";
  const flow = steps[order.mode];
  const at = flow.findIndex(([s]) => s === order.status);

  return (
    <main style={store ? themeStyle(store.theme) : undefined} className="min-h-dvh px-3 py-6 sm:py-10">
      <div className="mx-auto max-w-md">
        <p className="text-center font-display text-xl font-bold">{order.storeName}</p>
        <article className="mt-4 animate-[rise_.5s] ticket-edge bg-surface px-5 py-8 sm:px-8">
          <header className="text-center">
            <p className="font-ticket text-xs tracking-[0.2em] text-muted uppercase">
              Comanda · {clock(order.createdAt)}
            </p>
            <p className="font-ticket text-[5.5rem] leading-none font-medium tracking-tighter tabular">
              <span className="sr-only">Pedido número </span>
              <span aria-hidden className="text-3xl text-muted">#</span>
              {order.number}
            </p>
            <div role="status">
              <h1 className={cn("mt-3 text-3xl font-bold", cancelled && "text-bad")}>{headline[order.status]}</h1>
            </div>
            {open && order.etaMinutes && (
              <p className="mt-2">
                Previsão: <strong className="font-ticket">{clock(new Date(order.createdAt.getTime() + order.etaMinutes * 60_000))}</strong>
                <span className="text-muted"> (cerca de {order.etaMinutes} min)</span>
              </p>
            )}
          </header>

          <div className="my-6 tear-line" />

          {cancelled ? (
            <p className="text-center text-muted">Fale com a loja para entender o que aconteceu.</p>
          ) : (
            <ol aria-label="Andamento do pedido">
              {flow.map(([status, label], i) => {
                const done = i < at || order.status === "concluido";
                const now = i === at && open;
                return (
                  <li key={status} aria-current={now ? "step" : undefined} className="relative flex min-h-11 gap-3 last:min-h-0">
                    {i < flow.length - 1 && <span aria-hidden className={cn("absolute top-7 bottom-0 left-[13px] border-l-2", done ? "border-ink" : "border-dashed border-line")} />}
                    <span aria-hidden className={cn("relative grid size-7 shrink-0 place-items-center rounded-full border-2", done ? "border-ink bg-ink text-paper" : now ? "border-accent bg-accent text-accent-ink" : "border-line")}>
                      {done ? <Check className="size-4" /> : now && <span className="size-2.5 animate-pulse rounded-full bg-current" />}
                    </span>
                    <span className={cn("pt-0.5", now ? "font-display text-lg font-bold" : done ? "font-medium" : "text-muted")}>
                      {label}
                      {done && <span className="sr-only"> (feito)</span>}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}

          <div className="my-6 tear-line" />

          <h2 className="sr-only">Itens</h2>
          <ul className="grid gap-3">
            {order.lines.map((line, i) => (
              <li key={i}>
                <Leader className="text-[15px] font-semibold" label={<><span className="font-ticket">{line.quantity}×</span> {line.name}</>} value={money(line.totalCents)} />
                {line.options.length > 0 && <p className="text-sm text-muted">{line.options.map((o) => o.name).join(", ")}</p>}
                {line.note && <p className="text-sm break-words text-muted italic">“{line.note}”</p>}
              </li>
            ))}
          </ul>
          <div className="mt-4 grid gap-1 border-t border-line pt-4">
            <Leader label="Subtotal" value={money(order.subtotalCents)} />
            {order.mode === "entrega" && <Leader label="Entrega" value={order.deliveryCents ? money(order.deliveryCents) : "grátis"} />}
            {order.discountCents > 0 && <Leader label={order.couponCode ? `Cupom ${order.couponCode}` : "Desconto"} value={`- ${money(order.discountCents)}`} />}
            <Leader className="mt-1 text-2xl font-bold" label="Total" value={money(order.totalCents)} />
          </div>

          <div className="my-6 tear-line" />

          <dl className="grid gap-2 text-[15px]">
            {(
              [
                ["Cliente", order.customerName],
                [order.mode === "entrega" ? "Entrega em" : "Onde", order.mode === "entrega" ? order.zoneName : order.mode === "mesa" ? `Mesa ${order.tableNumber}` : "Retirada no balcão"],
                ["Pagamento", `${paymentLabels[order.payment]}${order.changeForCents ? `, troco para ${money(order.changeForCents)}` : ""}`],
                ["Observação", order.note],
              ] as const
            )
              .filter(([, value]) => value)
              .map(([term, value]) => (
                <div key={term} className="flex justify-between gap-4">
                  <dt className="text-muted">{term}</dt>
                  <dd className="min-w-0 text-right font-medium break-words">{value}</dd>
                </div>
              ))}
          </dl>
          {open && <p className="mt-4 text-center text-sm text-muted">O pagamento é feito {order.mode === "entrega" ? "na entrega" : order.mode === "mesa" ? "na mesa ou no caixa" : "na retirada"}. Esta página se atualiza sozinha.</p>}
        </article>

        <div className="mt-5 grid gap-2">
          {whatsapp && (
            <a target="_blank" rel="noreferrer" className={buttonClass({ size: "lg" })} href={`https://wa.me/${whatsapp.length <= 11 ? "55" : ""}${whatsapp}?text=${encodeURIComponent(`Olá! É sobre o pedido #${order.number}.`)}`}>
              <MessageCircle className="size-5" /> Chamar a loja no WhatsApp
            </a>
          )}
          <Link href={`/loja/${order.storeSlug}`} className={buttonClass({ variant: "outline", size: "lg" })}>
            Voltar ao cardápio
          </Link>
        </div>
      </div>
      {open && <OrderPoller token={order.token} status={order.status} />}
    </main>
  );
}
