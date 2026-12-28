"use client";
import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-4 px-5 py-12">
      <p className="font-ticket text-sm text-muted">Comanda devolvida</p>
      <h1 className="text-4xl font-extrabold">Algo deu errado do nosso lado.</h1>
      <p className="text-muted">Tente de novo. Se continuar, volte daqui a pouco.</p>
      {error.digest && <p className="font-ticket text-sm break-all text-muted">Código: {error.digest}</p>}
      <div className="mt-2 flex flex-wrap gap-3">
        <Button size="lg" onClick={() => retry()}>Tentar de novo</Button>
        <ButtonLink href="/" size="lg" variant="outline">Ir ao início</ButtonLink>
      </div>
    </main>
  );
}
