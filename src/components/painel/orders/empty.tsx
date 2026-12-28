"use client";
import { Copy, MessageCircle } from "lucide-react";
import { Button, ButtonLink, buttonClass } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

export function EmptyBoard({ storeUrl, live }: { storeUrl: string; live: boolean }) {
  const copy = () =>
    navigator.clipboard.writeText(storeUrl).then(
      () => toast("Link copiado"),
      () => toast("Não deu para copiar. Selecione o link e copie", "bad"),
    );
  return (
    <div className="mx-auto mt-4 max-w-md [filter:drop-shadow(0_10px_24px_rgb(23_26_59/0.1))]">
      <div className="ticket-edge bg-surface px-6 py-10 text-center">
        <p aria-hidden className="font-ticket text-5xl tracking-tighter text-ink/20">#001</p>
        <h2 className="mt-3 text-2xl font-extrabold">{live ? "Esperando o primeiro pedido" : "Sua loja ainda não está no ar"}</h2>
        <p className="mt-2 text-muted">
          {live ? "Mande o link para seus clientes. O pedido aparece aqui sozinho." : "Confira o que falta e publique para começar a receber pedidos."}
        </p>
        <p className="tear-line mt-6 pt-4 font-ticket text-sm break-all">{storeUrl.replace(/^https?:\/\//, "")}</p>
        {live ? (
          <div className="mt-4 grid gap-2">
            <a href={`https://wa.me/?text=${encodeURIComponent(`Faça seu pedido direto com a gente: ${storeUrl}`)}`} target="_blank" rel="noreferrer" className={buttonClass({ size: "lg" })}>
              <MessageCircle aria-hidden className="size-5" /> Enviar no WhatsApp
            </a>
            <Button variant="outline" onClick={copy}>
              <Copy aria-hidden className="size-4" /> Copiar link
            </Button>
          </div>
        ) : (
          <ButtonLink href="/painel/ajustes#publicar" size="lg" className="mt-4 w-full">Publicar a loja</ButtonLink>
        )}
      </div>
    </div>
  );
}
