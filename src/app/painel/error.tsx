"use client";
import { Button } from "@/components/ui/button";

export default function PanelError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-sm px-6 py-20 text-center">
      <h1 className="text-2xl font-extrabold">Não deu para abrir esta tela</h1>
      <p className="mt-2 text-muted">Confira sua internet e tente de novo. Seus dados continuam salvos.</p>
      <Button className="mt-5" onClick={reset}>Tentar de novo</Button>
    </div>
  );
}
