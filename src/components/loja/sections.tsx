import { AtSign, MapPin, MessageCircle, Phone, Plus } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { money, phone } from "@/domain/format";
import { weekdayNames } from "@/domain/hours";
import type { Banner, Product, Store } from "@/domain/types";
import { cn } from "@/lib/cn";
import { OpenProduct } from "./ordering";
import { PriceTag } from "./price-tag";
import { NoPhoto } from "./product-bits";
import { Leader } from "./ticket-row";

const rail = "flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 no-scrollbar lg:scroll-px-0 lg:px-0";
const heading = "px-4 font-display text-4xl font-bold sm:text-5xl lg:px-0";

export function Banners({ title, banners }: { title: string; banners: Banner[] }) {
  const one = banners.length === 1;
  return (
    <section aria-label={title || "Novidades"} className="pt-6">
      {title && <h2 className={cn(heading, "mb-4")}>{title}</h2>}
      <ul className={rail} tabIndex={one ? undefined : 0}>
        {banners.map((b) => (
          <li key={b.id} className={cn("relative aspect-[16/10] shrink-0 snap-start overflow-hidden rounded-card sm:aspect-[21/9]", one ? "w-full" : "w-[86%] sm:w-[72%]")}>
            {b.imageUrl && <Photo src={b.imageUrl} alt="" sizes="(min-width: 1024px) 640px, 86vw" />}
            <div className={cn("absolute inset-0 flex flex-col justify-end p-4 sm:p-6", b.imageUrl ? "bg-linear-to-t from-black/80 via-black/30 to-transparent text-white" : "bg-ink text-paper")}>
              <p className="font-display text-2xl leading-tight font-bold sm:text-3xl">{b.title}</p>
              {b.subtitle && <p className="mt-1 max-w-md text-[15px] opacity-90">{b.subtitle}</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Featured({ title, products }: { title: string; products: Product[] }) {
  return (
    <section aria-labelledby="destaques-title" className="pt-10">
      <h2 id="destaques-title" className={cn(heading, "mb-4")}>{title || "Destaques"}</h2>
      <ul className={rail}>
        {products.map((p, i) => (
          <li key={p.id} className="group relative w-[68%] shrink-0 snap-start sm:w-64">
            <div className={cn("relative aspect-[4/5] overflow-hidden rounded-card", !p.available && "opacity-50 grayscale")}>
              {p.imageUrl ? (
                <Photo src={p.imageUrl} alt="" sizes="(min-width: 640px) 256px, 68vw" className="transition duration-500 ease-out-soft group-hover:scale-[1.04]" />
              ) : (
                <NoPhoto name={p.name} />
              )}
              <span aria-hidden className="absolute top-0 left-3 bg-accent px-2 pt-2 pb-1 font-ticket text-sm text-accent-ink">{String(i + 1).padStart(2, "0")}</span>
              {p.available && (
                <span aria-hidden className="absolute right-2 bottom-2 grid size-11 place-items-center rounded-full bg-accent text-accent-ink">
                  <Plus className="size-5" />
                </span>
              )}
            </div>
            <h3 className="mt-3 font-display text-xl leading-tight font-bold">
              {p.available ? <OpenProduct id={p.id}>{p.name}</OpenProduct> : p.name}
            </h3>
            <div className="mt-1">{p.available ? <PriceTag product={p} /> : <p className="font-ticket text-sm uppercase">Esgotado</p>}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function About({ title, text }: { title: string; text: string }) {
  return (
    <section aria-labelledby="sobre-title" className="px-4 pt-16 lg:px-0">
      <h2 id="sobre-title" className="font-ticket text-sm tracking-[0.18em] text-muted uppercase">{title || "Sobre a casa"}</h2>
      <p className="mt-3 max-w-2xl font-display text-2xl leading-snug whitespace-pre-line sm:text-3xl">{text}</p>
    </section>
  );
}

export function hasInfo(store: Store) {
  return store.hours.windows.length > 0 || store.contact.street || store.contact.whatsapp || store.contact.instagram;
}

export function Info({ title, store }: { title: string; store: Store }) {
  const { contact: c, hours } = store;
  const address = [c.street, c.neighborhood, [c.city, c.state].filter(Boolean).join(" - ")].filter(Boolean).join(", ");
  const handle = c.instagram.replace(/^@|.*instagram\.com\/|\/$/g, "");
  const digits = c.whatsapp.replace(/\D/g, "");
  const days = [1, 2, 3, 4, 5, 6, 0].map((day) => ({
    day,
    text: hours.windows
      .filter((w) => w.weekday === day)
      .sort((a, b) => a.open.localeCompare(b.open))
      .map((w) => (w.open === w.close ? "24 horas" : `${w.open} às ${w.close}`))
      .join(" · "),
  }));
  const link = buttonClass({ variant: "outline" }, "justify-start! whitespace-normal!");
  return (
    <section aria-labelledby="horarios-title" className="px-4 pt-16 lg:px-0">
      <h2 id="horarios-title" className="font-display text-4xl font-bold">{title || "Horários"}</h2>
      <div className="mt-5 grid gap-8 md:grid-cols-2">
        {hours.windows.length > 0 && (
          <table className="w-full self-start text-[15px]">
            <caption className="sr-only">Horário de funcionamento</caption>
            <tbody>
              {days.map((d) => (
                <tr key={d.day} className="border-b border-dashed border-line">
                  <th scope="row" className="py-2.5 text-left font-semibold">{weekdayNames[d.day]}</th>
                  <td className={cn("py-2.5 text-right font-ticket tabular", !d.text && "text-muted")}>{d.text || "fechado"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="grid content-start gap-2">
          {address && (
            <>
              <p className="mb-1 text-lg">{address}</p>
              <a className={link} target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${store.name}, ${address}`)}`}>
                <MapPin className="size-5 shrink-0" /> Ver no mapa
              </a>
            </>
          )}
          {digits && (
            <a className={link} target="_blank" rel="noreferrer" href={`https://wa.me/${digits.length <= 11 ? "55" : ""}${digits}`}>
              <MessageCircle className="size-5 shrink-0" /> WhatsApp {phone(digits)}
            </a>
          )}
          {c.phone && (
            <a className={link} href={`tel:${c.phone.replace(/\D/g, "")}`}>
              <Phone className="size-5 shrink-0" /> {phone(c.phone.replace(/\D/g, ""))}
            </a>
          )}
          {handle && (
            <a className={link} target="_blank" rel="noreferrer" href={`https://www.instagram.com/${encodeURIComponent(handle)}`}>
              <AtSign className="size-5 shrink-0" /> {handle}
            </a>
          )}
        </div>
      </div>
      {store.fulfillment.delivery && store.fulfillment.zones.length > 0 && (
        <details className="mt-8 border-y border-line">
          <summary className="flex min-h-12 items-center font-semibold">Bairros atendidos ({store.fulfillment.zones.length})</summary>
          <div className="grid gap-2 pb-4 sm:grid-cols-2 sm:gap-x-10">
            {store.fulfillment.zones.map((z) => (
              <Leader key={z.id} label={z.name} value={z.feeCents ? money(z.feeCents) : "grátis"} />
            ))}
          </div>
        </details>
      )}
    </section>
  );
}
