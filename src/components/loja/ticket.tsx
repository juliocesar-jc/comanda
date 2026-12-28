"use client";
import { money } from "@/domain/format";
import type { PricedLine } from "@/domain/pricing";
import { cn } from "@/lib/cn";
import { setQuantity } from "./cart";
import styles from "./loja.module.css";
import { useOrdering } from "./ordering";
import { Stepper } from "./stepper";
import { Leader } from "./ticket-row";

type Props = {
  slug: string;
  storeName: string;
  lines: (PricedLine & { key: string })[];
  added: { key: string; n: number } | null;
  total: number;
  table: number | null;
};

/** The cart, drawn as the paper order ticket. */
export function Ticket({ slug, storeName, lines, added, total, table }: Props) {
  const { open } = useOrdering();
  return (
    <div className="ticket-edge bg-surface px-4 py-6">
      <header className="text-center font-ticket text-xs uppercase">
        <p className="text-sm font-medium tracking-[0.2em]">Comanda</p>
        <p className="mt-1 truncate text-muted">
          {storeName}
          {table !== null && ` · mesa ${table}`}
        </p>
      </header>
      <div className="mt-4 tear-line" />
      {lines.length === 0 ? (
        <div className="pt-2 text-center">
          <div aria-hidden className="space-y-8 pt-6 pb-5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="border-b border-line" />
            ))}
          </div>
          <p className="font-semibold">Sua comanda está em branco</p>
          <p className="mt-1 text-sm text-muted">Toque em um item do cardápio para anotar.</p>
        </div>
      ) : (
        <>
          <ul>
            {lines.map((line) => (
              <li
                key={added?.key === line.key ? `${line.key}-${added.n}` : line.key}
                className={cn("-mx-2 border-b border-dashed border-line px-2 py-3", added?.key === line.key && styles.printed)}
              >
                <Leader className="text-[15px] font-semibold" label={<><span className="font-ticket">{line.quantity}×</span> {line.name}</>} value={<span className="text-sm">{money(line.totalCents)}</span>} />
                {line.options.length > 0 && <p className="mt-0.5 text-sm text-muted">{line.options.map((o) => o.name).join(", ")}</p>}
                {line.note && <p className="mt-0.5 text-sm break-words text-muted italic">“{line.note}”</p>}
                <div className="mt-2 flex items-center justify-between gap-2">
                  <Stepper compact min={0} value={line.quantity} name={line.name} onChange={(q) => setQuantity(slug, line.key, q)} />
                  <button type="button" onClick={() => open(line.productId, line.key)} className="h-11 px-2 text-sm font-semibold underline decoration-dotted underline-offset-4">
                    Editar<span className="sr-only"> {line.name}</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="pt-4">
            <Leader className="text-lg font-bold" label="Subtotal" value={money(total)} />
            <p className="mt-1 text-sm text-muted">{table !== null ? "Sem taxa na mesa." : "Taxa de entrega calculada ao finalizar."}</p>
          </div>
        </>
      )}
    </div>
  );
}
