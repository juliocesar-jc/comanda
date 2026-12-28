import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { brand } from "@/config/brand";

const links = [
  ["#conta", "Faça a conta"],
  ["#como", "Como funciona"],
  ["#lojas", "Lojas de exemplo"],
  ["#planos", "Planos"],
];

const onBlue = "[--accent:#ffdf6b] [--accent-ink:#171a3b]";

export function SiteHeader() {
  return (
    <header className={`mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4 text-white sm:px-8 ${onBlue}`}>
      <Link href="/" aria-label={`${brand.name}, início`} className="flex min-h-11 items-center">
        <Logo />
      </Link>
      <nav aria-label="Principal" className="hidden gap-7 text-[15px] font-medium lg:flex">
        {links.map(([href, label]) => (
          <a key={href} href={href} className="py-3 underline-offset-8 hover:underline">{label}</a>
        ))}
      </nav>
      <div className="flex items-center gap-1 sm:gap-3">
        <Link href="/entrar" className="grid min-h-11 place-items-center px-3 text-[15px] font-semibold underline-offset-4 hover:underline">
          Entrar
        </Link>
        <ButtonLink href="/criar-conta" className="max-[25rem]:hidden">Testar grátis</ButtonLink>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const column = "grid content-start gap-1";
  const item = "flex min-h-11 items-center underline-offset-4 hover:underline";
  return (
    <footer className="bg-[#0f1233] text-white [--accent:#ffdf6b] [--accent-ink:#171a3b]">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-white/75">{brand.description}</p>
        </div>
        <nav aria-label="Página" className={column}>
          {links.map(([href, label]) => (
            <a key={href} href={href} className={item}>{label}</a>
          ))}
        </nav>
        <nav aria-label="Conta" className={column}>
          <Link href="/criar-conta" className={item}>Criar minha loja</Link>
          <Link href="/entrar" className={item}>Entrar no painel</Link>
          <Link href="/conta" className={item}>Meus pedidos</Link>
        </nav>
      </div>
    </footer>
  );
}
