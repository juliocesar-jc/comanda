import { money } from "@/domain/format";
import { cn } from "@/lib/cn";
import s from "./site.module.css";

const items = [
  ["2x Smash duplo", 56_00],
  ["1x Batata rústica", 16_00],
  ["1x Refri lata", 8_00],
] as const;
const total = items.reduce((sum, [, cents]) => sum + cents, 0);
const commission = Math.round(total * 0.23);
const plain = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");

/** Teeth marks: a run of arcs from the right edge down to the bottom edge, in percent of the ticket. */
function biteEdge() {
  const from = [100, 70.5] as const;
  const to = [20, 100] as const;
  const points: string[] = [];
  const bites = 5;
  const at = (t: number) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
  for (let b = 0; b < bites; b++) {
    const [ax, ay] = at(b / bites);
    const [bx, by] = at((b + 1) / bites);
    const cx = (ax + bx) / 2 - 7;
    const cy = (ay + by) / 2 - 6.5;
    for (let i = 0; i < 8; i++) {
      const t = i / 8;
      const x = (1 - t) ** 2 * ax + 2 * (1 - t) * t * cx + t * t * bx;
      const y = (1 - t) ** 2 * ay + 2 * (1 - t) * t * cy + t * t * by;
      points.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
    }
  }
  points.push(`${to[0]}% ${to[1]}%`);
  return points.join(",");
}
const edge = biteEdge();
const bittenClip = `polygon(0 0,100% 0,${edge},0 100%)`;
const pieceClip = `polygon(${edge},100% 100%)`;

function Face({ marketplace }: { marketplace: boolean }) {
  return (
    <div className={cn("ticket-edge flex h-full flex-col px-[1.1em] pt-[1.5em] pb-[1.3em] font-ticket leading-[1.45] text-[#171a3b]", marketplace ? "bg-copy-pink" : "bg-surface")}>
      <p className="flex justify-between gap-2 text-[0.86em] uppercase">
        <span>Nº 0042</span>
        <span>{marketplace ? "2ª via" : "1ª via"}</span>
      </p>
      <p className="mt-[0.5em] font-display text-[1.45em] leading-[1.05] font-extrabold tracking-tight">
        {marketplace ? "No app com comissão" : "Na sua loja"}
      </p>
      <ul className="mt-[0.8em] border-t border-dashed border-[#171a3b]/40 pt-[0.7em]">
        {items.map(([name, cents]) => (
          <li key={name} className="flex justify-between gap-[0.6em] whitespace-nowrap">
            <span>{name}</span>
            <span>{plain(cents)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-[0.5em] flex justify-between border-t border-dashed border-[#171a3b]/40 pt-[0.5em] font-medium">
        <span>TOTAL</span>
        <span>{plain(total)}</span>
      </p>
      <p className="mt-[0.9em] text-[0.86em] uppercase">Fica com você</p>
      <p className="font-display text-[2.5em] leading-none font-extrabold tracking-tight tabular">
        {money(marketplace ? total - commission : total)}
      </p>
      {marketplace ? (
        <p className="mt-auto text-right">
          <span className="block text-[0.86em] uppercase">Comissão 23%</span>
          <span className="font-display text-[1.9em] leading-none font-extrabold text-[#9c1239]">−{plain(commission)}</span>
        </p>
      ) : (
        <p className="mt-auto self-center -rotate-6 rounded-[0.5em] border-[0.16em] border-[#2836c4] px-[0.8em] py-[0.25em] text-center font-medium text-[#2836c4] uppercase">
          Comissão R$ 0,00
        </p>
      )}
    </div>
  );
}

/** The product in one object: the same order, printed twice. */
export function HeroTickets() {
  return (
    <figure className="m-0">
      <div aria-hidden className="relative z-10 h-3 rounded-full bg-[#0f1233] shadow-[0_2px_0_rgb(255_255_255/0.18)]" />
      <div className={cn("-mt-1.5 grid grid-cols-2 gap-3 px-2 sm:gap-6 sm:px-5", s.slot)}>
        <div className={s.print}>
          <div className={s.paper}>
            <div className="relative aspect-[10/18.4]">
              <div className="absolute inset-0" style={{ clipPath: bittenClip }}>
                <Face marketplace />
              </div>
              <div aria-hidden className={cn("absolute inset-0", s.piece)}>
                <div className="absolute inset-0" style={{ clipPath: pieceClip }}>
                  <Face marketplace />
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className={cn(s.print, s.printLate)}>
          <div className={s.paper}>
            <div className="aspect-[10/18.4]">
              <Face marketplace={false} />
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mt-[clamp(2.5rem,8vw,4.5rem)] px-2 text-sm text-white/80">
        O mesmo pedido de {money(total)}. A comissão de 23% é um exemplo, e a mensalidade fica fora da conta do pedido.{" "}
        <a href="#conta" className="font-semibold text-copy-yellow underline underline-offset-4">
          Coloque a sua taxa
        </a>
        .
      </figcaption>
    </figure>
  );
}
