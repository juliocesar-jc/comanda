"use client";
import { BarChart3, ChevronRight, Ellipsis, Palette, QrCode, ReceiptText, Settings, Ticket, Truck, UtensilsCrossed } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/cn";

const main = [
  { href: "/painel", label: "Pedidos", icon: ReceiptText },
  { href: "/painel/cardapio", label: "Cardápio", icon: UtensilsCrossed },
  { href: "/painel/aparencia", label: "Aparência", icon: Palette },
];
const more = [
  { href: "/painel/entrega", label: "Entrega e pagamento", icon: Truck },
  { href: "/painel/mesas", label: "Mesas com QR Code", icon: QrCode },
  { href: "/painel/cupons", label: "Cupons", icon: Ticket },
  { href: "/painel/relatorios", label: "Relatórios", icon: BarChart3 },
  { href: "/painel/ajustes", label: "Ajustes da loja", icon: Settings },
];

export function SideNav() {
  const path = usePathname();
  return (
    <nav aria-label="Painel" className="grid gap-0.5">
      {[...main, ...more].map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={cn("flex min-h-11 items-center gap-3 rounded-control px-3 text-[15px] font-semibold text-muted transition hover:bg-wash hover:text-ink", path === href && "bg-ink text-paper hover:bg-ink hover:text-paper", href === "/painel/entrega" && "mt-3")}>
          <Icon aria-hidden className="size-[18px] shrink-0" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function BottomNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const inMore = more.some((m) => m.href === path);
  const item = "relative flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold text-muted";
  const active = "text-accent after:absolute after:top-0 after:h-[3px] after:w-10 after:rounded-b after:bg-accent";
  return (
    <>
      <nav aria-label="Painel" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden print:hidden">
        {main.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={cn(item, path === href && active)}>
            <Icon aria-hidden className="size-5" />
            {label}
          </Link>
        ))}
        <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={cn(item, inMore && active)}>
          <Ellipsis aria-hidden className="size-5" />
          Mais
        </button>
      </nav>
      <Sheet open={open} onClose={() => setOpen(false)} title="Mais">
        <ul className="-my-2 divide-y divide-line">
          {more.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link href={href} onClick={() => setOpen(false)} className="flex min-h-14 items-center gap-3 font-semibold">
                <Icon aria-hidden className="size-5 text-accent" />
                {label}
                <ChevronRight aria-hidden className="ml-auto size-4 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}
