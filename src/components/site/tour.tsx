import { cn } from "@/lib/cn";
import s from "./site.module.css";

const menu = [
  { name: "Smash duplo", text: "Dois discos, cheddar e picles", price: "R$ 28,00", tone: "#e7a13c" },
  { name: "Batata rústica", text: "Com maionese da casa", price: "R$ 16,00", tone: "#d9b35a" },
  { name: "Refri lata", text: "350 ml, bem gelado", price: "R$ 8,00", tone: "#8a3b2a" },
];

export function StorefrontMini() {
  return (
    <div aria-hidden className="mx-auto w-full max-w-[19rem] rounded-[2.4rem] bg-[#171a3b] p-2.5 shadow-[0_30px_40px_-20px_rgb(23_26_59/0.55)]">
      <div className="overflow-hidden rounded-[1.9rem] bg-[#fff8ef] text-[#24130c]">
        <div className="bg-[#c8371b] px-5 pt-7 pb-5 text-white">
          <p className="font-display text-3xl leading-none font-extrabold">Brasa Burger</p>
          <p className="mt-2 inline-block rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#146c4a]">Aberto até 23:00</p>
        </div>
        <div className="flex gap-2 px-4 py-3 text-xs font-semibold">
          <span className="rounded-full bg-[#24130c] px-3 py-1.5 text-white">Entrega</span>
          <span className="rounded-full border border-[#24130c]/20 px-3 py-1.5">Retirada</span>
          <span className="rounded-full border border-[#24130c]/20 px-3 py-1.5">Mesa</span>
        </div>
        <ul className="px-4">
          {menu.map((item) => (
            <li key={item.name} className="flex items-center gap-3 border-t border-[#24130c]/12 py-3">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold">{item.name}</span>
                <span className="block truncate text-xs opacity-75">{item.text}</span>
                <span className="mt-1 block text-sm font-semibold">{item.price}</span>
              </span>
              <span className="size-14 shrink-0 rounded-xl" style={{ background: `radial-gradient(circle at 35% 30%, #fff6 0 8%, ${item.tone} 40%, #5a2a14)` }} />
            </li>
          ))}
        </ul>
        <div className="m-3 flex justify-between rounded-xl bg-[#c8371b] px-4 py-3 text-sm font-bold text-white">
          <span>Ver sacola (3)</span>
          <span>R$ 52,00</span>
        </div>
      </div>
    </div>
  );
}

const columns = [
  { title: "Novo", color: "bg-copy-yellow", orders: [["0043", "Entrega · Centro", "2x Smash duplo, 1x Refri", "R$ 71,00"], ["0044", "Mesa 6", "1x Batata rústica", "R$ 16,00"]] },
  { title: "Em preparo", color: "bg-copy-pink", orders: [["0042", "Retirada", "2x Smash, batata, refri", "R$ 80,00"]] },
  { title: "Pronto", color: "bg-[#c9efdc]", orders: [["0041", "Entrega · Vila Nova", "1x Smash duplo", "R$ 34,00"]] },
];

export function BoardMini() {
  return (
    <div aria-hidden className="grid grid-cols-3 gap-2 rounded-card bg-[#0f1233] p-2 sm:gap-3 sm:p-3">
      {columns.map((col) => (
        <div key={col.title} className="min-w-0">
          <p className="flex justify-between px-1 py-2 text-xs font-bold text-white sm:text-sm">
            <span className="truncate">{col.title}</span>
            <span className="font-ticket">{col.orders.length}</span>
          </p>
          <div className="grid gap-2">
            {col.orders.map(([number, where, what, price]) => (
              <div key={number} className={cn("ticket-edge px-2 py-3.5 font-ticket text-[10px] leading-snug text-[#171a3b] sm:px-3 sm:text-xs", col.color)}>
                <p className="text-sm font-medium sm:text-base">Nº {number}</p>
                <p className="mt-0.5 font-medium">{where}</p>
                <p className="mt-1.5 border-t border-dashed border-[#171a3b]/40 pt-1.5">{what}</p>
                <p className="mt-1.5 font-medium">{price}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

const groups = [
  { legend: "Cor", name: "cor", start: "tomate", options: [["tomate", "Tomate"], ["verde", "Folha"], ["azul", "Carbono"], ["noite", "Noite"]] },
  { legend: "Letra", name: "letra", start: "editorial", options: [["editorial", "Editorial"], ["moderna", "Moderna"], ["classica", "Clássica"]] },
  { legend: "Cantos", name: "cantos", start: "suave", options: [["reto", "Reto"], ["suave", "Suave"], ["redondo", "Redondo"]] },
];

export function ThemeMini() {
  return (
    <div className={cn("grid overflow-hidden rounded-card border border-line bg-surface sm:grid-cols-[1.1fr_1fr]", s.editor)}>
      <div className="grid content-start gap-5 p-4 sm:p-6">
        {groups.map((group) => (
          <fieldset key={group.name}>
            <legend className="mb-2 text-sm font-semibold">{group.legend}</legend>
            <div className="flex flex-wrap gap-2">
              {group.options.map(([value, label]) => (
                <label key={value} className="flex min-h-11 items-center rounded-full border border-line px-3.5 text-sm font-medium has-checked:border-ink has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
                  <input type="radio" name={`demo-${group.name}`} value={value} defaultChecked={value === group.start} className="sr-only" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <div aria-hidden className={cn("grid content-center gap-3 p-5 sm:p-6", s.preview)}>
        <p className={cn("text-3xl leading-tight", s.previewTitle)}>Sua loja, do seu jeito</p>
        <div className={cn("flex justify-between gap-3 p-4", s.previewBox)}>
          <span>
            <span className="block font-bold">Prato da casa</span>
            <span className="text-sm opacity-80">Feito na hora</span>
          </span>
          <span className="font-semibold">R$ 32,00</span>
        </div>
        <span className={cn("px-4 py-3 text-center font-bold", s.previewButton)}>Adicionar</span>
      </div>
    </div>
  );
}
