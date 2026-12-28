import type { Metadata } from "next";
import { HomeLink } from "@/components/conta/shell";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NotFound() {
  return (
    <main className="grid min-h-dvh content-center justify-items-center gap-8 bg-[#2836c4] px-5 py-12 [--accent:#ffdf6b] [--accent-ink:#171a3b]">
      <HomeLink className="text-white" />
      <div className="w-full max-w-sm -rotate-2 drop-shadow-2xl">
        <div className="ticket-edge bg-white px-7 py-10 text-[#171a3b]">
          <p className="flex justify-between font-ticket text-sm"><span>Nº 0404</span><span>sem via</span></p>
          <h1 className="mt-6 text-4xl leading-none font-extrabold">Essa comanda não existe.</h1>
          <p className="mt-4 border-t-2 border-dashed border-[#171a3b]/30 pt-4">O endereço pode ter mudado ou foi digitado errado.</p>
        </div>
      </div>
      <ButtonLink href="/" size="lg">Voltar ao início</ButtonLink>
    </main>
  );
}
