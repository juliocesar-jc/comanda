"use client";
import { Bell, BellOff, WifiOff } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@/components/ui/toast";
import { Sheet } from "@/components/ui/sheet";
import { money, statusLabels } from "@/domain/format";
import type { OrderStatus } from "@/domain/types";
import { cn } from "@/lib/cn";
import { boardOrders, setOrderStatus } from "@/server/actions/orders";
import { run } from "../run";
import { Confirm, Segmented } from "../ui";
import { EmptyBoard } from "./empty";
import { Receipt } from "./print";
import { useNewOrderSound } from "./sound";
import { Ticket, elapsed, orderNumber } from "./ticket";
import type { BoardOrder } from "./types";

const columns = [
  { status: "novo", title: "Novos", short: "Novos" },
  { status: "preparando", title: "Em preparo", short: "Preparo" },
  { status: "pronto", title: "Prontos", short: "Prontos" },
  { status: "em_entrega", title: "Em entrega", short: "Entrega" },
] as const;
type Column = (typeof columns)[number]["status"];
type Tab = Column | "fim";

export function Board({ initial, now: serverNow, storeName, storeUrl, live, demo }: { initial: BoardOrder[]; now: number; storeName: string; storeUrl: string; live: boolean; demo: boolean }) {
  const [orders, setOrders] = useState(initial);
  /** Status changes shown before the server confirms them. */
  const [pending, setPending] = useState<Record<string, OrderStatus>>({});
  const [now, setNow] = useState(serverNow);
  const [offline, setOffline] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("novo");
  const [cancelling, setCancelling] = useState<BoardOrder | null>(null);
  const [printing, setPrinting] = useState<BoardOrder | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const version = useRef(0);
  const seen = useRef(new Set(initial.map((o) => o.id)));
  const sound = useNewOrderSound();
  const play = useRef(sound.play);
  useEffect(() => {
    play.current = sound.play;
  });

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    let running = false;
    const poll = async () => {
      if (running) return;
      running = true;
      clearTimeout(timer);
      const startedAt = version.current;
      try {
        const response = demo
          ? Response.json(await boardOrders())
          : await fetch("/api/painel/pedidos", { cache: "no-store" });
        if (response.status === 401) setOffline("Sua sessão terminou. Entre de novo para ver os pedidos.");
        else if (!response.ok) throw new Error();
        else {
          const list: BoardOrder[] = (await response.json()) ?? [];
          // A change made while this request was in flight wins over its older answer.
          if (startedAt === version.current) {
            const fresh = list.filter((o) => o.status === "novo" && !seen.current.has(o.id));
            list.forEach((o) => seen.current.add(o.id));
            setOrders(list);
            if (fresh.length) {
              play.current();
              toast(fresh.length === 1 ? `Pedido novo: ${orderNumber(fresh[0].number)}` : `${fresh.length} pedidos novos`);
            }
          }
          setOffline(null);
        }
      } catch {
        setOffline("Sem conexão. Os pedidos voltam a atualizar sozinhos.");
      }
      setNow(Date.now());
      running = false;
      if (!stopped) timer = setTimeout(poll, document.hidden ? 20_000 : 6_000);
    };
    const onVisible = () => {
      if (!document.hidden) void poll();
      else {
        clearTimeout(timer);
        timer = setTimeout(poll, 20_000);
      }
    };
    timer = setTimeout(poll, 6_000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [demo]);

  const view = orders.map((o) => (pending[o.id] ? { ...o, status: pending[o.id] } : o));
  const waiting = view.filter((o) => o.status === "novo").length;
  useEffect(() => {
    const title = () => {
      const wanted = `${waiting ? `(${waiting}) ` : ""}Pedidos | Comanda`;
      if (document.title !== wanted) document.title = wanted;
    };
    title();
    // Streamed metadata can arrive after this effect, so keep the count in place.
    const observer = new MutationObserver(title);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [waiting]);

  const move = async (order: BoardOrder, status: OrderStatus) => {
    version.current++;
    setPending((p) => ({ ...p, [order.id]: status }));
    const result = await run(() => setOrderStatus(order.id, status), `${orderNumber(order.number)}: ${statusLabels[status].toLowerCase()}`);
    version.current++;
    if (result.ok)
      setOrders((list) => list.map((o) => (o.id === order.id ? { ...o, status, updatedAt: new Date().toISOString() } : o)));
    setPending((p) => {
      const rest = { ...p };
      delete rest[order.id];
      return rest;
    });
  };

  const donePrinting = useCallback(() => setPrinting(null), []);
  const ticket = (o: BoardOrder) => (
    <Ticket key={o.id} order={o} now={now} onAdvance={move} onCancel={setCancelling} onPrint={setPrinting} />
  );
  // The queue is served oldest first.
  const inColumn = (status: Column) => view.filter((o) => o.status === status).sort((a, b) => a.number - b.number);
  const finished = view.filter((o) => o.status === "concluido" || o.status === "cancelado").sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const openOrder = view.find((o) => o.id === opened);
  const soundOn = sound.enabled && sound.ready;

  const finishedList = finished.length ? (
    <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
      {finished.map((o) => (
        <li key={o.id}>
          <button type="button" onClick={() => setOpened(o.id)} className="grid min-h-14 w-full grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-2 text-left hover:bg-wash">
            <span className="font-ticket text-lg">{orderNumber(o.number)}</span>
            <span className="min-w-0">
              <span className="block truncate font-semibold">{o.customerName}</span>
              <span className={cn("block text-sm", o.status === "cancelado" ? "text-bad" : "text-muted")}>{statusLabels[o.status]}</span>
            </span>
            <span className={cn("tabular font-ticket text-sm", o.status === "cancelado" && "text-muted line-through")}>{money(o.totalCents)}</span>
          </button>
        </li>
      ))}
    </ul>
  ) : (
    <p className="text-sm text-muted">Os pedidos finalizados nas últimas 24 horas aparecem aqui.</p>
  );

  return (
    <div className="px-4 pt-4 pb-10 md:px-6 md:pt-6">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] leading-tight font-extrabold md:text-4xl">Pedidos</h1>
        <button type="button" aria-pressed={soundOn} onClick={sound.toggle} className={cn("flex min-h-11 items-center gap-2 rounded-control border px-3 text-sm font-semibold", soundOn ? "border-transparent bg-copy-yellow text-[#171a3b]" : "border-line bg-surface")}>
          {soundOn ? <Bell aria-hidden className="size-4" /> : <BellOff aria-hidden className="size-4" />}
          {soundOn ? "Som ligado" : sound.enabled ? "Toque para ligar o som" : "Ligar som"}
        </button>
      </header>
      {offline && (
        <p role="alert" className="mb-4 flex items-center gap-2 rounded-control bg-copy-pink px-3 py-2.5 text-sm font-semibold text-[#171a3b]">
          <WifiOff aria-hidden className="size-4 shrink-0" /> {offline}
        </p>
      )}

      {view.length === 0 ? (
        <EmptyBoard storeUrl={storeUrl} live={live} />
      ) : (
        <>
          <div className="xl:hidden">
            <div className="sticky top-16 z-20 -mx-4 bg-paper px-4 py-2 md:top-0 md:-mx-6 md:px-6">
              <Segmented
                label="Etapa dos pedidos"
                value={tab}
                onChange={setTab}
                options={[...columns.map((c) => ({ value: c.status as Tab, label: <TabLabel text={c.short} n={inColumn(c.status).length} alert={c.status === "novo"} /> })), { value: "fim" as Tab, label: <TabLabel text="Feitos" n={finished.length} /> }]}
              />
            </div>
            <div className="mt-3">
              {tab === "fim" ? (
                finishedList
              ) : inColumn(tab).length ? (
                <div className="mx-auto grid max-w-md items-start gap-4 md:max-w-none md:grid-cols-2">{inColumn(tab).map(ticket)}</div>
              ) : (
                <p className="rounded-card border border-dashed border-line px-4 py-10 text-center text-muted">Nada nesta etapa agora.</p>
              )}
            </div>
          </div>

          <div className="hidden xl:block">
            <div className="grid grid-cols-4 items-start gap-4">
              {columns.map((c) => {
                const list = inColumn(c.status);
                const late = list.filter((o) => elapsed(o, now).late).length;
                return (
                  <section key={c.status} aria-label={c.title} className="min-w-0">
                    <h2 className={cn("mb-3 flex items-baseline gap-2 border-b-[3px] pb-2 text-lg font-bold", c.status === "novo" && list.length ? "border-accent" : "border-line")}>
                      {c.title}
                      <span className="tabular font-ticket text-base font-normal text-muted">{list.length}</span>
                      {late > 0 && <span className="ml-auto text-sm text-warn">{late} atrasado{late > 1 && "s"}</span>}
                    </h2>
                    <div className="grid gap-4">
                      {list.map(ticket)}
                      {!list.length && <p className="rounded-card border border-dashed border-line px-3 py-8 text-center text-sm text-muted">Vazio</p>}
                    </div>
                  </section>
                );
              })}
            </div>
            <section className="mt-10 max-w-2xl">
              <h2 className="mb-3 text-lg font-bold">Finalizados recentes</h2>
              {finishedList}
            </section>
          </div>
        </>
      )}

      <Sheet open={!!openOrder} onClose={() => setOpened(null)} title={openOrder ? `Pedido ${orderNumber(openOrder.number)}` : "Pedido"}>
        {openOrder && ticket(openOrder)}
      </Sheet>
      <Confirm
        open={!!cancelling}
        title={`Cancelar o pedido ${cancelling ? orderNumber(cancelling.number) : ""}?`}
        body={<>O pedido de {cancelling?.customerName} não poderá ser reaberto. Avise o cliente pelo WhatsApp.</>}
        action="Cancelar pedido"
        onClose={() => setCancelling(null)}
        onConfirm={() => cancelling && move(cancelling, "cancelado")}
      />
      {printing && <Receipt order={printing} storeName={storeName} onDone={donePrinting} />}
    </div>
  );
}

function TabLabel({ text, n, alert }: { text: string; n: number; alert?: boolean }) {
  return (
    <span className="grid min-w-0 justify-items-center">
      <span className={cn("tabular font-ticket text-base leading-tight", alert && n > 0 && "rounded-full bg-accent px-2 text-accent-ink")}>{n}</span>
      <span className="text-[11px] leading-tight sm:text-sm">{text}</span>
    </span>
  );
}
