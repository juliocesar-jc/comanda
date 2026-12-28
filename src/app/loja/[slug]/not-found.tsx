import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="w-full max-w-sm ticket-edge bg-surface px-6 py-12 text-center">
        <p className="font-ticket text-sm text-muted uppercase">Erro 404</p>
        <h1 className="mt-3 text-3xl font-bold">Não achamos essa loja</h1>
        <p className="mt-2 text-muted">Confira o endereço ou peça o link de novo para o restaurante.</p>
        <ButtonLink href="/" className="mt-6">Ir para o início</ButtonLink>
      </div>
    </main>
  );
}
