import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Calculator } from "@/components/site/calculator";
import { SiteFooter, SiteHeader } from "@/components/site/header";
import s from "@/components/site/site.module.css";
import { HeroTickets } from "@/components/site/ticket";
import { BoardMini, StorefrontMini, ThemeMini } from "@/components/site/tour";
import { ButtonLink } from "@/components/ui/button";
import { TRIAL_DAYS, brand, planKeys, plans } from "@/config/brand";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: { absolute: `${brand.name}: ${brand.slogan} Delivery sem comissão para o seu restaurante` },
  alternates: { canonical: "/" },
};

const steps = [
  { title: "Escolha o nome e o endereço", text: "Crie a conta, dê nome à loja e ganhe um link só seu para pôr na bio e no balcão.", stub: "/loja/sua-casa" },
  { title: "Monte o cardápio e a cara", text: "Produtos, adicionais, horários, taxa por bairro, cores e letra. Tudo no painel, sem chamar ninguém.", stub: "salvou, já está na loja" },
  { title: "Abra e receba pedidos", text: "Cada pedido cai no seu painel. Você muda o status, o cliente acompanha e paga na entrega.", stub: "Novo → Em preparo → Pronto" },
];

// Colors and type mirror each demo store's theme in server/content/demo.ts.
const stores = [
  { slug: "brasa-burger", name: "Brasa Burger", kind: "Hamburgueria", note: "Hambúrguer na chapa, do jeito que você gosta.", look: "rounded-card bg-[#c8371b] text-[#fff8ef]", type: "font-display font-extrabold" },
  { slug: "forno-da-vila", name: "Forno da Vila", kind: "Pizzaria", note: "Pizza de massa longa, do forno para a sua mesa.", look: "rounded-[2px] bg-[#1f6b45] text-[#f7f4ea]", type: "font-[family-name:var(--font-classica)]" },
  { slug: "tigela-clara", name: "Tigela Clara", kind: "Bowls e açaí", note: "Bowls e açaí leves, montados na hora.", look: "rounded-[24px] bg-[#6b2fa0] text-[#faf6fd]", type: "font-[family-name:var(--font-editorial)]" },
];

const faq = [
  ["Como o cliente paga o pedido?", "Na entrega, na retirada ou na mesa: Pix, dinheiro ou cartão, direto para você. Ainda não temos pagamento online dentro da loja."],
  ["Posso usar o meu próprio domínio?", "Ainda não. Por enquanto, sua loja fica em um endereço da Comanda, com o nome que você escolher."],
  ["Não cobram mesmo nada por pedido?", "Nada. Você paga a mensalidade do plano. As taxas da sua maquininha e do seu banco continuam sendo suas."],
  ["Posso cancelar quando quiser?", "Pode. Não tem fidelidade nem multa."],
  ["De quem são os clientes e os pedidos?", "Seus. A loja leva a sua marca, o cliente compra de você e nós não mostramos concorrentes para ele."],
  ["Vocês fazem a entrega?", "Não. A entrega é sua, com o seu entregador e as taxas que você define por bairro."],
  ["Como funciona o teste?", `São ${TRIAL_DAYS} dias com tudo do plano Completo. Para continuar depois, a assinatura é ativada por nós.`],
];

const wrap = "mx-auto max-w-7xl px-5 sm:px-8";
const h2 = "text-[clamp(2.25rem,6.5vw,4.5rem)] leading-[0.95] font-extrabold";

export default function Page() {
  return (
    <div className="overflow-x-clip">
      <div className="bg-accent text-white">
        <SiteHeader />
        <main id="topo" className={cn(wrap, "grid items-center gap-9 pt-3 pb-16 sm:gap-12 sm:pt-6 sm:pb-20 [--accent:#ffdf6b] [--accent-ink:#171a3b] lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:pt-10 lg:pb-28")}>
          <div>
            <h1 className={cn("text-[clamp(3.5rem,17.5vw,6rem)] leading-[0.86] font-extrabold tracking-[-0.045em] lg:text-[clamp(5rem,8.4vw,7.75rem)]", s.headline)}>
              Quem <br className="max-lg:hidden" />
              comanda <br />
              <em>é você.</em>
            </h1>
            <p className="mt-5 max-w-md text-lg leading-snug sm:mt-7 sm:text-xl">
              Sua loja própria de delivery, retirada e mesa. Com a sua marca, os seus clientes e <strong>zero comissão por pedido</strong>.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 sm:mt-8">
              <ButtonLink href="/criar-conta" size="lg">
                Criar minha loja <ArrowRight aria-hidden className="size-5" />
              </ButtonLink>
              <p className="text-[15px] text-white/85">
                {TRIAL_DAYS} dias grátis. Depois, a partir de R$ {plans.essencial.priceCents / 100} por mês.
              </p>
            </div>
          </div>
          <HeroTickets />
        </main>
      </div>

      <section id="conta" aria-labelledby="conta-titulo" className="bg-copy-yellow text-[#171a3b]">
        <div className={cn(wrap, "py-20 lg:py-28")}>
          <h2 id="conta-titulo" className={cn(h2, "max-w-3xl")}>Faça a conta com os seus números.</h2>
          <p className="mt-5 mb-12 max-w-xl text-lg">Comissão cresce junto com a venda. Mensalidade não.</p>
          <Calculator />
        </div>
      </section>

      <section id="como" aria-labelledby="como-titulo" className={cn(wrap, "py-20 lg:py-28")}>
        <h2 id="como-titulo" className={cn(h2, "max-w-2xl")}>Três passos até o primeiro pedido.</h2>
        <ol className="mt-12">
          {steps.map((step, i) => (
            <li key={step.title} className={cn("grid gap-x-10 gap-y-3 border-t-2 border-dashed border-ink/20 py-8 md:grid-cols-[9rem_1fr_17rem] md:items-center", s.reveal)}>
              <span aria-hidden className="font-ticket text-5xl text-accent md:text-7xl">0{i + 1}</span>
              <div>
                <h3 className="text-2xl font-bold md:text-3xl">{step.title}</h3>
                <p className="mt-2 max-w-lg text-lg text-muted">{step.text}</p>
              </div>
              <p className="justify-self-start rounded-control bg-wash px-3 py-2 font-ticket text-sm md:justify-self-end">{step.stub}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="tour-titulo" className="bg-wash py-20 lg:py-28">
        <div className={wrap}>
          <h2 id="tour-titulo" className={cn(h2, "max-w-3xl")}>Do pedido à cozinha, sem papel perdido.</h2>

          <div className={cn("mt-16 grid items-center gap-10 lg:grid-cols-2", s.reveal)}>
            <div className="max-w-md">
              <h3 className="text-3xl font-bold">A loja que o cliente vê</h3>
              <p className="mt-3 text-lg text-muted">Abre no navegador do celular, sem instalar nada. Dá para pedir como visitante ou com conta, para entrega, retirada ou mesa.</p>
              <p className="mt-3 text-muted">No plano Completo, cada mesa ganha um QR Code.</p>
            </div>
            <StorefrontMini />
          </div>

          <div className={cn("mt-24 grid items-center gap-10 lg:grid-cols-[1.35fr_1fr]", s.reveal)}>
            <div className="max-w-md lg:order-2">
              <h3 className="text-3xl font-bold">O painel que a cozinha segue</h3>
              <p className="mt-3 text-lg text-muted">Os pedidos entram numerados, como na comanda de papel. Um toque leva de novo para em preparo, pronto e saiu para entrega.</p>
              <p className="mt-3 text-muted">Cupons e relatórios de vendas a partir do plano Profissional.</p>
            </div>
            <BoardMini />
          </div>

          <div className={cn("mt-24 grid items-center gap-10 lg:grid-cols-[1fr_1.35fr]", s.reveal)}>
            <div className="max-w-md">
              <h3 className="text-3xl font-bold">A cara que você escolhe</h3>
              <p className="mt-3 text-lg text-muted">Cor, letra, cantos e a ordem das seções. Experimente agora: é uma amostra do editor.</p>
            </div>
            <ThemeMini />
          </div>
        </div>
      </section>

      <section id="lojas" aria-labelledby="lojas-titulo" className={cn(wrap, "py-20 lg:py-28")}>
        <h2 id="lojas-titulo" className={cn(h2, "max-w-3xl")}>Três casas, três caras. Entre e peça.</h2>
        <p className="mt-5 max-w-xl text-lg text-muted">São lojas de demonstração, feitas por nós. Os pedidos não chegam em cozinha nenhuma.</p>
        <ul className="mt-12 grid gap-5 md:grid-cols-[1.3fr_1fr_1fr]">
          {stores.map((store) => (
            <li key={store.slug} className={s.reveal}>
              <Link href={`/loja/${store.slug}`} className={cn("group flex h-full min-h-72 flex-col justify-between p-6 transition hover:-translate-y-1 motion-reduce:hover:translate-y-0", store.look)}>
                <span className="flex items-center justify-between gap-3 font-ticket text-sm">
                  {store.kind}
                  <ArrowUpRight aria-hidden className="size-6 transition group-hover:rotate-45" />
                </span>
                <span>
                  <h3 className={cn("text-[2.75rem] leading-none tracking-tight", store.type)}>{store.name}</h3>
                  <span className="mt-3 block max-w-xs">{store.note}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="planos" aria-labelledby="planos-titulo" className="bg-accent text-white">
        <div className={cn(wrap, "py-20 lg:py-28")}>
          <h2 id="planos-titulo" className={h2}>Um preço por mês. Só.</h2>
          <p className="mt-5 max-w-xl text-lg">{TRIAL_DAYS} dias grátis, com tudo do Completo. Zero comissão em qualquer plano.</p>
          <ul className="mt-12 grid gap-6 lg:grid-cols-3">
            {planKeys.map((key) => {
              const plan = plans[key];
              const paper = { essencial: "bg-surface", profissional: "bg-copy-yellow", completo: "bg-copy-pink" }[key];
              return (
                <li key={key} className={cn("ticket-edge flex flex-col px-7 py-10 text-[#171a3b] lg:min-h-[31rem]", paper)}>
                  <h3 className="text-3xl font-extrabold">{plan.name}</h3>
                  <p className="mt-2 lg:min-h-12">{plan.pitch}</p>
                  <p className="mt-5 flex items-baseline gap-1.5 border-y-2 border-dashed border-[#171a3b]/30 py-5">
                    <span className="font-display text-6xl font-extrabold tracking-tight tabular">R$ {plan.priceCents / 100}</span>
                    <span className="font-ticket">por mês</span>
                  </p>
                  <ul className="mt-5 mb-8 grid gap-2.5 font-ticket text-[15px]">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex gap-2.5">
                        <span aria-hidden>+</span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <ButtonLink href="/criar-conta" variant="ink" size="lg" className="mt-auto bg-[#171a3b] text-white" aria-label={`Testar grátis, plano ${plan.name}`}>
                    Testar grátis
                  </ButtonLink>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section aria-labelledby="faq-titulo" className={cn(wrap, "grid gap-10 py-20 lg:grid-cols-[1fr_1.4fr] lg:py-28")}>
        <h2 id="faq-titulo" className={cn(h2, "lg:sticky lg:top-8 lg:self-start")}>Sem letra miúda.</h2>
        <div className={s.faq}>
          {faq.map(([question, answer]) => (
            <details key={question} className="border-b-2 border-dashed border-ink/20">
              <summary className="flex min-h-16 list-none items-center justify-between gap-4 py-4 text-lg font-semibold sm:text-xl">{question}</summary>
              <p className="max-w-2xl pb-6 text-lg text-muted">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section aria-labelledby="final-titulo" className="bg-copy-pink text-[#171a3b]">
        <div className={cn(wrap, "py-20 lg:py-28")}>
          <h2 id="final-titulo" className="max-w-5xl text-[clamp(2.75rem,10vw,7.5rem)] leading-[0.9] font-extrabold tracking-[-0.04em]">
            O próximo pedido pode ser todo seu.
          </h2>
          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
            <ButtonLink href="/criar-conta" size="lg" variant="ink" className="bg-[#171a3b] text-white">
              Criar minha loja <ArrowRight aria-hidden className="size-5" />
            </ButtonLink>
            <p className="font-ticket text-sm">{TRIAL_DAYS} dias grátis. Cancele quando quiser.</p>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
