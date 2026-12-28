import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/logo";
import { brand } from "@/config/brand";
import { cn } from "@/lib/cn";

export function HomeLink({ className }: { className?: string }) {
  return (
    <Link href="/" aria-label={`${brand.name}, início`} className={cn("inline-flex min-h-11 items-center", className)}>
      <Logo />
    </Link>
  );
}

/** Header and column shared by the signed-in pages outside the merchant panel. */
export function PageShell({ children, aside, wide }: { children: ReactNode; aside?: ReactNode; wide?: boolean }) {
  return (
    <div className={cn("mx-auto px-5 pb-20 sm:px-8", wide ? "max-w-7xl" : "max-w-5xl")}>
      <header className="flex items-center justify-between gap-4 py-4">
        <HomeLink />
        {aside}
      </header>
      <main>{children}</main>
    </div>
  );
}

/** Login and sign-up: the form on paper, the slogan on carbon blue beside it on large screens. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <aside className="hidden flex-col justify-between bg-[#2836c4] p-12 text-white lg:flex [--accent:#ffdf6b] [--accent-ink:#171a3b]">
        <HomeLink className="self-start" />
        <div className="max-w-md">
          <p className="font-display text-8xl leading-[0.86] font-extrabold tracking-[-0.045em]">
            Quem comanda <span className="text-copy-yellow">é você.</span>
          </p>
          <div className="mt-12 rotate-[-2deg] drop-shadow-2xl">
            <div className="ticket-edge bg-white px-7 py-8 font-ticket text-[#171a3b]">
              <p className="flex justify-between"><span>Nº 0001</span><span>1ª via</span></p>
              <p className="mt-4 border-t border-dashed border-[#171a3b]/40 pt-4">A loja é sua. O cliente também.</p>
              <p className="mt-4 flex justify-between border-t border-dashed border-[#171a3b]/40 pt-4 font-medium">
                <span>Comissão por pedido</span><span>R$ 0,00</span>
              </p>
            </div>
          </div>
        </div>
        <p className="text-white/75">{brand.name}</p>
      </aside>
      <main className="flex flex-col overflow-x-clip px-5 pb-12 sm:px-8">
        <HomeLink className="mt-4 self-start lg:hidden" />
        <div className="m-auto w-full max-w-sm pt-10">{children}</div>
      </main>
    </div>
  );
}
