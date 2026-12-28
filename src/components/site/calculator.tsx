"use client";
import { useId, useState } from "react";
import { type PlanKey, planKeys, plans } from "@/config/brand";
import { money } from "@/domain/format";
import { cn } from "@/lib/cn";

type SliderProps = { label: string; value: number; min: number; max: number; step: number; limit: number; prefix?: string; suffix?: string; onChange: (v: number) => void };

function Slider({ label, value, min, max, step, limit, prefix, suffix, onChange }: SliderProps) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-4">
        <label htmlFor={id} className="text-base font-semibold">{label}</label>
        <span className="flex h-11 w-32 shrink-0 items-center gap-1 rounded-control border border-[#171a3b]/25 bg-white px-3 font-ticket focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/25">
          {prefix && <span aria-hidden>{prefix}</span>}
          <input
            id={id}
            type="number"
            inputMode="numeric"
            min={0}
            max={limit}
            value={String(value)}
            onFocus={(e) => e.target.select()}
            onChange={(e) => onChange(Math.min(limit, Math.max(0, Number(e.target.value) || 0)))}
            className="w-full min-w-0 bg-transparent text-right text-lg outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          />
          {suffix && <span aria-hidden>{suffix}</span>}
        </span>
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-11 w-full cursor-pointer accent-[#2836c4]"
      />
    </div>
  );
}

export function Calculator() {
  const [orders, setOrders] = useState(300);
  const [ticket, setTicket] = useState(60);
  const [percent, setPercent] = useState(23);
  const [planKey, setPlanKey] = useState<PlanKey>("profissional");

  const sales = orders * ticket * 100;
  const commission = Math.round((sales * percent) / 100);
  const plan = plans[planKey];
  const difference = commission - plan.priceCents;

  const row = "flex items-baseline justify-between gap-4";
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_25rem] lg:gap-16">
      <div className="grid gap-5">
        <Slider label="Pedidos por mês" value={orders} min={20} max={2000} step={10} limit={20000} onChange={setOrders} />
        <Slider label="Valor médio do pedido" value={ticket} min={15} max={200} step={1} limit={2000} prefix="R$" onChange={setTicket} />
        <Slider label="Comissão que você paga hoje" value={percent} min={0} max={40} step={1} limit={100} suffix="%" onChange={setPercent} />
        <p className="text-sm">Os 23% são só um ponto de partida. Olhe o seu extrato e ajuste.</p>
        <fieldset className="mt-2">
          <legend className="mb-2 font-semibold">Comparar com o plano</legend>
          <div className="grid grid-cols-3 gap-2">
            {planKeys.map((key) => (
              <label key={key} className={cn("grid min-h-14 place-content-center rounded-control border px-1 text-center has-focus-visible:outline-2 has-focus-visible:outline-accent", key === planKey ? "border-[#171a3b] bg-[#171a3b] text-white" : "border-[#171a3b]/30")}>
                <input type="radio" name="plano" className="sr-only" checked={key === planKey} onChange={() => setPlanKey(key)} />
                <span className="text-sm font-semibold">{plans[key].name}</span>
                <span className="font-ticket text-xs">R$ {plans[key].priceCents / 100}/mês</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="drop-shadow-[0_18px_22px_rgb(90_60_0/0.22)] lg:rotate-1">
        <div className="ticket-edge bg-white px-6 py-8 font-ticket text-[15px]">
          <p className="text-center text-xs uppercase">Conta do mês, estimativa</p>
          <p className={cn(row, "mt-5")}><span>Você vende</span><span className="tabular">{money(sales)}</span></p>
          <div className="my-4 tear-line border-[#171a3b]/30" />
          <p className={row}><span>Comissão de {percent}%</span><span className="tabular text-bad">{money(commission)}</span></p>
          <p className={cn(row, "mt-1")}><span>Comanda {plan.name}</span><span className="tabular">{money(plan.priceCents)}</span></p>
          <div className="my-4 tear-line border-[#171a3b]/30" />
          <output aria-live="polite" className="block">
            <span className="block text-xs uppercase">{difference >= 0 ? "Fica no seu caixa por mês" : "Neste volume, custa a mais por mês"}</span>
            <span className={cn("mt-1 block font-display text-[clamp(2.4rem,11vw,3.25rem)] leading-none font-extrabold tracking-tight tabular", difference >= 0 ? "text-accent" : "text-bad")}>
              {money(Math.abs(difference))}
            </span>
            <span className="mt-3 block">
              {difference >= 0 ? `Em 12 meses: ${money(difference * 12)}.` : "Com poucas vendas, a comissão sai mais barata. Preferimos que você saiba."}
            </span>
          </output>
          {planKey === "essencial" && <p className="mt-4 text-xs">O Essencial vai até {plan.maxProducts} produtos e não inclui cupons.</p>}
        </div>
      </div>
    </div>
  );
}
