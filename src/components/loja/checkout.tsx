"use client";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, Suspense, use, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, inputClass, Select, TextArea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { modeLabels, money, parseMoney, paymentLabels } from "@/domain/format";
import { type CouponRule, couponProblem, quote } from "@/domain/pricing";
import type { Category, FulfillmentMode, PaymentMethod, Product, Store } from "@/domain/types";
import { cn } from "@/lib/cn";
import { checkCoupon, placeOrder } from "@/server/actions/orders";
import { clearCart, droppedMessage, priceCart, reconcile, setQuantity, useCart, useHydrated } from "./cart";
import { CheckoutFill, type SavedAddress } from "./checkout-account";
import { FormSkeleton } from "./skeletons";
import { Stepper } from "./stepper";
import { Leader } from "./ticket-row";

export type CheckoutStore = Pick<Store, "name" | "fulfillment" | "contact">;
type Props = { slug: string; store: CheckoutStore; categories: Category[]; products: Product[]; hasCoupons: Promise<boolean>; status: ReactNode; account: ReactNode };

const PERSON = "comanda:cliente";

function savedPerson(): { name: string; phone: string } {
  try {
    const data = JSON.parse(localStorage.getItem(PERSON) ?? "{}");
    return { name: typeof data.name === "string" ? data.name : "", phone: typeof data.phone === "string" ? data.phone : "" };
  } catch {
    return { name: "", phone: "" };
  }
}

const maskPhone = (value: string) => {
  const d = value.replace(/\D/g, "").slice(0, 11);
  if (d.length < 3) return d;
  const split = d.length > 10 ? 7 : 6;
  return `(${d.slice(0, 2)}) ${d.slice(2, split)}${d.length > split ? `-${d.slice(split)}` : ""}`;
};

export function Checkout(props: Props) {
  const hydrated = useHydrated();
  return hydrated ? <Form {...props} /> : <FormSkeleton />;
}

function When({ promise, children }: { promise: Promise<boolean>; children: ReactNode }) {
  return use(promise) ? children : null;
}

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="grid min-w-0 gap-4">
      <legend className="mb-4 w-full border-b-2 border-ink pb-2 font-display text-2xl font-bold">{title}</legend>
      {children}
    </fieldset>
  );
}

const choice = "relative flex min-h-12 items-center justify-center rounded-control border-2 border-line bg-surface px-3 text-center font-semibold has-checked:border-ink has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent";

function Form({ slug, store, categories, products, hasCoupons, status, account }: Props) {
  const router = useRouter();
  const cart = useCart(slug);
  const { fulfillment } = store;
  const table = fulfillment.dineIn ? cart.table : null;

  const modes = ([["entrega", fulfillment.delivery && fulfillment.zones.length > 0], ["retirada", fulfillment.pickup], ["mesa", fulfillment.dineIn]] as const)
    .filter(([, on]) => on)
    .map(([m]) => m);

  const [picked, setPicked] = useState<FulfillmentMode | null>(null);
  const mode: FulfillmentMode = picked ?? (table !== null ? "mesa" : (modes[0] ?? "retirada"));
  const [name, setName] = useState(() => savedPerson().name);
  const [phoneText, setPhone] = useState(() => maskPhone(savedPerson().phone));
  const [zoneId, setZone] = useState("");
  const [address, setAddress] = useState("");
  const [complement, setComplement] = useState("");
  const [tableText, setTableText] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>(fulfillment.payments[0]);
  const [change, setChange] = useState("");
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<{ code: string; rule: CouponRule } | null>(null);
  const [couponError, setCouponError] = useState("");
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const attempt = useRef<string | null>(null);
  const busy = useRef(false);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const dropped = reconcile(slug, products);
    if (dropped) toast(droppedMessage(dropped), "bad");
  }, [slug, products]);

  // The router keeps this page alive after leaving, so a finished attempt must be reset.
  useLayoutEffect(
    () => () => {
      setSent(false);
      setSending(false);
      busy.current = false;
    },
    [],
  );

  /** Updates a field and drops its error, so a fixed field stops looking wrong. */
  function edit(field: string, set: (value: string) => void, value: string) {
    set(value);
    setErrors((e) => (field in e ? Object.fromEntries(Object.entries(e).filter(([k]) => k !== field)) : e));
    setFailure("");
  }

  const fillName = useCallback((value: string) => setName((v) => v || value), []);
  // An entry with an id is the automatic prefill and never overwrites what was typed.
  const fillAddress = useCallback((a: SavedAddress) => {
    setAddress((v) => (a.id && v ? v : a.street));
    setComplement((v) => (a.id && v ? v : a.complement));
  }, []);

  const lines = priceCart(products, cart.lines);
  const tableNumber = table ?? Number(tableText);

  let priced: ReturnType<typeof quote> | null = null;
  let quoteError = "";
  let couponNote = "";
  if (lines.length) {
    const input = { lines: cart.lines, mode, zoneId: mode === "entrega" && zoneId ? zoneId : undefined };
    const content = { store: store as Store, products, categories };
    try {
      const now = new Date();
      priced = quote(content, input, now);
      if (coupon) {
        couponNote = couponProblem(coupon.rule, priced.subtotalCents, now) ?? "";
        if (!couponNote) priced = quote(content, { ...input, coupon: coupon.rule }, now);
      }
    } catch (error) {
      quoteError = error instanceof Error ? error.message : "Revise o carrinho";
    }
  }
  const belowMinimum = priced?.zone && priced.subtotalCents < priced.zone.minOrderCents ? priced.zone.minOrderCents : 0;

  async function applyCoupon() {
    if (!code.trim() || !priced) return;
    setChecking(true);
    setCouponError("");
    try {
      const result = await checkCoupon(slug, code, priced.subtotalCents);
      if (result.ok) setCoupon({ code: code.trim().toUpperCase(), rule: result.data });
      else {
        setCoupon(null);
        setCouponError(result.error);
      }
    } catch {
      setCouponError("Não deu para conferir o cupom. Tente de novo");
    }
    setChecking(false);
  }

  function focusFirstError() {
    requestAnimationFrame(() => {
      const el = form.current?.querySelector<HTMLElement>("[aria-invalid=true]") ?? form.current?.querySelector<HTMLElement>("[data-failure]");
      el?.scrollIntoView({ block: "center" });
      el?.focus({ preventScroll: true });
    });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy.current || !priced) return;
    const digits = phoneText.replace(/\D/g, "");
    const changeCents = payment === "dinheiro" && change.trim() ? parseMoney(change) : null;
    const local: Record<string, string> = {};
    if (name.trim().length < 2) local.customerName = "Informe seu nome";
    if (!/^\d{10,11}$/.test(digits)) local.customerPhone = "Informe um telefone com DDD";
    if (mode === "entrega" && !zoneId) local.zoneId = "Escolha o bairro";
    if (mode === "entrega" && address.trim().length < 5) local.address = "Informe rua e número";
    if (mode === "mesa" && !(Number.isInteger(tableNumber) && tableNumber >= 1 && tableNumber <= fulfillment.tables)) local.table = `Informe uma mesa de 1 a ${fulfillment.tables}`;
    if (payment === "dinheiro" && change.trim() && (changeCents === null || changeCents < priced.totalCents)) local.changeForCents = `O troco deve ser para ${money(priced.totalCents)} ou mais`;
    setErrors(local);
    setFailure("");
    if (Object.keys(local).length) return focusFirstError();

    busy.current = true;
    setSending(true);
    attempt.current ??= crypto.randomUUID();
    try {
      const result = await placeOrder({
        storeSlug: slug,
        idempotencyKey: attempt.current,
        lines: cart.lines.map(({ productId, quantity, optionIds, note }) => ({ productId, quantity, optionIds, note })),
        mode,
        customerName: name,
        customerPhone: digits,
        zoneId: mode === "entrega" ? zoneId : undefined,
        address: mode === "entrega" ? address : "",
        addressComplement: mode === "entrega" ? complement : "",
        table: mode === "mesa" ? tableNumber : undefined,
        payment,
        changeForCents: changeCents ?? undefined,
        couponCode: coupon && !couponNote ? coupon.code : undefined,
        note,
      });
      if (result.ok) {
        try {
          localStorage.setItem(PERSON, JSON.stringify({ name: name.trim(), phone: digits }));
        } catch {}
        attempt.current = null;
        setSent(true);
        clearCart(slug);
        setCoupon(null);
        setNote("");
        router.push(`/pedido/${result.data.token}`);
        return;
      }
      setFailure(result.error);
      setErrors(result.fields ?? {});
    } catch {
      setFailure("Sem conexão com a loja. Confira sua internet e tente de novo");
    }
    busy.current = false;
    setSending(false);
    focusFirstError();
  }

  const back = (
    <Link href={`/loja/${slug}`} className="inline-flex min-h-11 items-center gap-2 font-semibold">
      <ArrowLeft className="size-5" /> Voltar ao cardápio
    </Link>
  );

  if (sent)
    return (
      <p role="status" className="grid min-h-[70dvh] place-items-center px-4 text-center font-display text-2xl">
        Pedido anotado. Abrindo sua comanda...
      </p>
    );

  if (lines.length === 0)
    return (
      <div className="grid min-h-[80dvh] place-items-center px-4">
        <div className="w-full max-w-sm ticket-edge bg-surface px-6 py-12 text-center">
          <h1 className="text-3xl font-bold">Sua comanda está em branco</h1>
          <p className="mt-2 text-muted">Escolha alguma coisa no cardápio para continuar.</p>
          <ButtonLink href={`/loja/${slug}`} className="mt-6">Ver o cardápio</ButtonLink>
        </div>
      </div>
    );

  return (
    <CheckoutFill.Provider value={{ delivery: mode === "entrega", street: address, fillName, fillAddress }}>
      <div className="mx-auto max-w-[1080px] px-4 pt-3 pb-16 lg:px-8">
        {back}
        <h1 className="mt-2 font-display text-4xl font-bold sm:text-5xl">Fechar a comanda</h1>
        <p className="mt-1 text-muted">{store.name}. Você paga só {mode === "entrega" ? "na entrega" : mode === "retirada" ? "na retirada" : "na mesa"}.</p>
        {status}

        <form ref={form} onSubmit={submit} noValidate className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <div className="grid min-w-0 gap-10">
            <Step title="Como você quer receber?">
              {modes.length === 0 ? (
                <p>Esta loja não está recebendo pedidos agora.</p>
              ) : (
                <div className="grid grid-flow-col gap-2">
                  {modes.map((m) => (
                    <label key={m} className={choice}>
                      <input type="radio" name="mode" className="sr-only" checked={mode === m} onChange={() => setPicked(m)} />
                      {modeLabels[m]}
                    </label>
                  ))}
                </div>
              )}
              {mode === "mesa" &&
                (table !== null ? (
                  <p className="font-ticket text-lg uppercase">Mesa {table}</p>
                ) : (
                  <Field label="Número da mesa" inputMode="numeric" value={tableText} onChange={(e) => edit("table", setTableText, e.target.value.replace(/\D/g, "").slice(0, 3))} error={errors.table} />
                ))}
              {mode === "retirada" && (
                <p className="text-muted">
                  Pronto em cerca de {fulfillment.pickupEtaMinutes} min. {store.contact.street && `Retire em ${store.contact.street}, ${store.contact.neighborhood}.`}
                </p>
              )}
            </Step>

            <Step title="Quem está pedindo?">
              {account}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nome" autoComplete="name" value={name} onChange={(e) => edit("customerName", setName, e.target.value)} error={errors.customerName} maxLength={80} required />
                <Field label="Celular com DDD" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="(11) 90000-0000" value={phoneText} onChange={(e) => edit("customerPhone", setPhone, maskPhone(e.target.value))} error={errors.customerPhone} required />
              </div>
              {mode === "entrega" && (
                <>
                  <Select label="Bairro" value={zoneId} onChange={(e) => edit("zoneId", setZone, e.target.value)} error={errors.zoneId} required>
                    <option value="">Escolha o bairro</option>
                    {fulfillment.zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name} · {z.feeCents ? money(z.feeCents) : "entrega grátis"} · {z.etaMinutes} min
                      </option>
                    ))}
                  </Select>
                  {belowMinimum > 0 && <p role="alert" className="-mt-2 text-sm font-medium text-bad">O pedido mínimo para este bairro é {money(belowMinimum)} em itens.</p>}
                  <Field label="Rua e número" autoComplete="address-line1" value={address} onChange={(e) => edit("address", setAddress, e.target.value)} error={errors.address} maxLength={200} required />
                  <Field label="Complemento ou referência" autoComplete="address-line2" value={complement} onChange={(e) => setComplement(e.target.value)} error={errors.addressComplement} maxLength={100} />
                </>
              )}
            </Step>

            <Step title="Pagamento">
              <p className="-mt-2 text-muted">Nada é cobrado agora. Você acerta direto com a loja {mode === "entrega" ? "quando o pedido chegar" : mode === "retirada" ? "ao retirar" : "na mesa ou no caixa"}.</p>
              <div className="grid grid-cols-2 gap-2">
                {fulfillment.payments.map((p) => (
                  <label key={p} className={choice}>
                    <input type="radio" name="payment" className="sr-only" checked={payment === p} onChange={() => setPayment(p)} />
                    {paymentLabels[p]}
                  </label>
                ))}
              </div>
              {payment === "dinheiro" && <Field label="Troco para quanto?" inputMode="decimal" placeholder="Deixe vazio se não precisar" value={change} onChange={(e) => edit("changeForCents", setChange, e.target.value)} error={errors.changeForCents} />}
              {payment === "pix" && (
                <p className="rounded-control border-2 border-dashed border-line p-3 text-[15px]">
                  {fulfillment.pixKey ? (
                    <>
                      Chave Pix da loja: <strong className="font-ticket break-all">{fulfillment.pixKey}</strong>
                      <span className="block text-muted">Faça o Pix na hora de receber e mostre o comprovante.</span>
                    </>
                  ) : (
                    "A loja passa a chave Pix na hora do pagamento."
                  )}
                </p>
              )}
              <TextArea label="Observação para o pedido" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} rows={2} error={errors.note} />
            </Step>
          </div>

          <aside aria-label="Resumo do pedido" className="grid gap-4 lg:sticky lg:top-4">
            <div className="ticket-edge bg-surface px-4 py-6">
              <p className="text-center font-ticket text-sm font-medium tracking-[0.2em] uppercase">Comanda</p>
              <ul className="mt-3 border-t-2 border-dashed border-line">
                {lines.map((l) => (
                  <li key={l.key} className="border-b border-dashed border-line py-3">
                    <Leader className="text-[15px] font-semibold" label={l.name} value={money(l.totalCents)} />
                    {l.options.length > 0 && <p className="text-sm text-muted">{l.options.map((o) => o.name).join(", ")}</p>}
                    {l.note && <p className="text-sm break-words text-muted italic">“{l.note}”</p>}
                    <div className="mt-2">
                      <Stepper compact min={0} value={l.quantity} name={l.name} onChange={(q) => setQuantity(slug, l.key, q)} />
                    </div>
                  </li>
                ))}
              </ul>

              <Suspense fallback={<div className="h-28" />}>
                <When promise={hasCoupons}>
                  <div className="py-4">
                    <label htmlFor="coupon" className="text-sm font-semibold">Cupom</label>
                    <div className="mt-1.5 flex gap-2">
                      <input
                        id="coupon"
                        value={code}
                        onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 24))}
                        onKeyDown={(e) => {
                          if (e.key !== "Enter") return;
                          e.preventDefault();
                          applyCoupon();
                        }}
                        autoCapitalize="characters"
                        aria-describedby="coupon-note"
                        className={cn(inputClass, "h-11 min-w-0 font-ticket uppercase")}
                      />
                      <Button variant="outline" onClick={applyCoupon} loading={checking}>Aplicar</Button>
                    </div>
                    <p id="coupon-note" role="status" className={cn("mt-1 text-sm font-medium", couponError || couponNote || errors.couponCode ? "text-bad" : "text-good")}>
                      {couponError || errors.couponCode || couponNote || (coupon ? `Cupom ${coupon.code} aplicado` : "")}
                    </p>
                  </div>
                </When>
              </Suspense>

              {priced && (
                <div className="grid gap-1.5 border-t-2 border-dashed border-line pt-4">
                  <Leader label="Subtotal" value={money(priced.subtotalCents)} />
                  {mode === "entrega" && <Leader label="Entrega" value={!priced.zone ? "escolha o bairro" : priced.deliveryCents ? money(priced.deliveryCents) : "grátis"} />}
                  {priced.discountCents > 0 && <Leader label="Desconto" value={`- ${money(priced.discountCents)}`} />}
                  <Leader className="mt-1 text-2xl font-bold" label="Total" value={money(priced.totalCents)} />
                </div>
              )}
            </div>

            {(failure || quoteError) && (
              <p role="alert" data-failure tabIndex={-1} className="rounded-control border-2 border-bad bg-surface p-3 font-semibold text-bad">
                {failure || quoteError}
              </p>
            )}
            <Button type="submit" size="lg" className="w-full" loading={sending} disabled={!priced || modes.length === 0}>
              {sending ? "Enviando" : "Enviar pedido"}
            </Button>
          </aside>
        </form>
      </div>
    </CheckoutFill.Provider>
  );
}
