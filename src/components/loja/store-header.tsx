import { connection } from "next/server";
import { Suspense } from "react";
import { Photo } from "@/components/ui/photo";
import { money } from "@/domain/format";
import { openState } from "@/domain/hours";
import type { Store } from "@/domain/types";
import { cn } from "@/lib/cn";
import { storeCanSell } from "@/server/queries";
import styles from "./loja.module.css";
import { Leader } from "./ticket-row";

const range = (values: number[], format: (v: number) => string) => {
  const [min, max] = [Math.min(...values), Math.max(...values)];
  return min === max ? format(min) : `${format(min)} a ${format(max)}`;
};

export function StoreHeader({ store }: { store: Store }) {
  const { fulfillment: f, contact } = store;
  const delivers = f.delivery && f.zones.length > 0;
  return (
    <header>
      <div className="relative h-[34svh] max-h-[500px] min-h-56 overflow-hidden bg-accent lg:h-[52svh]">
        {store.coverUrl ? (
          <Photo src={store.coverUrl} alt="" sizes="100vw" preload />
        ) : (
          <span aria-hidden className="absolute -right-6 -bottom-16 font-display text-[18rem] leading-none font-bold text-accent-ink/20">
            {store.name.charAt(0)}
          </span>
        )}
      </div>
      <div className="relative mx-auto -mt-10 max-w-[1280px] lg:-mt-28 lg:px-8">
        <div className="grid gap-x-12 gap-y-5 ticket-edge bg-paper px-4 pt-7 pb-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-end lg:px-8 lg:pt-10">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              {store.logoUrl && (
                <span className="relative size-12 shrink-0 overflow-hidden rounded-full border border-line bg-surface">
                  <Photo src={store.logoUrl} alt={`Logo de ${store.name}`} sizes="48px" />
                </span>
              )}
              <p className="font-ticket text-xs tracking-[0.18em] text-muted uppercase">
                {[store.segment, contact.city].filter(Boolean).join(" · ")}
              </p>
            </div>
            <h1 className="mt-2 font-display text-[clamp(3rem,13vw,7rem)] leading-[0.9] font-bold tracking-tight break-words">{store.name}</h1>
            {store.tagline && <p className="mt-3 max-w-xl text-lg text-muted sm:text-xl">{store.tagline}</p>}
          </div>

          <div className="border-t-2 border-ink pt-3 text-[15px]">
            <Suspense fallback={<StatusLine label="Consultando horário" />}>
              <Status store={store} />
            </Suspense>
            <div className="mt-2 grid gap-1">
              {delivers && (
                <>
                  <Leader label="Entrega" value={range(f.zones.map((z) => z.feeCents), (v) => (v ? money(v) : "grátis"))} />
                  <Leader label="Chega em" value={`${range(f.zones.map((z) => z.etaMinutes), String)} min`} />
                </>
              )}
              {f.pickup && <Leader label="Retirada" value={`${f.pickupEtaMinutes} min`} />}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

function StatusLine({ label, open }: { label: string; open?: boolean }) {
  return (
    <p className="flex h-7 items-center gap-2 overflow-hidden font-semibold whitespace-nowrap">
      <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", open === undefined ? "bg-ink/25" : open ? cn("bg-good", styles.status) : "bg-bad")} />
      <span className="truncate">{label}</span>
    </p>
  );
}

async function Status({ store }: { store: Store }) {
  await connection();
  if (!(await storeCanSell(store.slug))) return <StatusLine open={false} label="Sem receber pedidos agora" />;
  const state = openState(store.hours, new Date());
  return <StatusLine open={state.open} label={state.label} />;
}
