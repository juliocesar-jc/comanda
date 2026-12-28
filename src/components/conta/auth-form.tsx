"use client";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useId, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { Tooltip } from "@/components/ui/tooltip";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/cn";

const messages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-mail ou senha não conferem.",
  USER_ALREADY_EXISTS: "Já existe uma conta com este e-mail. Entre com ela.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Já existe uma conta com este e-mail. Entre com ela.",
  INVALID_EMAIL: "Este e-mail não parece válido.",
  PASSWORD_TOO_SHORT: "A senha precisa ter pelo menos 8 caracteres.",
  PASSWORD_TOO_LONG: "A senha pode ter no máximo 128 caracteres.",
};

function translate(error: { code?: string; status?: number }) {
  if (error.status === 429) return "Muitas tentativas. Espere um minuto e tente de novo.";
  return messages[error.code ?? ""] ?? "Não deu certo agora. Tente de novo.";
}

const noSubscribe = () => () => {};

type Props = { mode: "entrar" | "criar"; next: string; nextParam?: string; googleEnabled: boolean; oauthFailed: boolean };

export function AuthForm({ mode, next, nextParam, googleEnabled, oauthFailed }: Props) {
  const creating = mode === "criar";
  const passwordId = useId();
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState(oauthFailed ? "Não foi possível entrar com o Google. Tente de novo." : "");
  // Stops a submit before hydration from doing a native request.
  const ready = useSyncExternalStore(noSubscribe, () => true, () => false);
  const query = nextParam ? `?next=${encodeURIComponent(nextParam)}` : "";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));
    setBusy("email");
    setError("");
    try {
      const result = creating
        ? await authClient.signUp.email({ email, password, name: String(data.get("name")).trim() })
        : await authClient.signIn.email({ email, password });
      if (result.error) {
        setError(translate(result.error));
        setBusy(null);
      } else {
        // A full load, so no page rendered for the signed-out visitor survives.
        window.location.assign(next);
      }
    } catch {
      setError("Sem conexão. Confira a internet e tente de novo.");
      setBusy(null);
    }
  }

  async function google() {
    setBusy("google");
    setError("");
    const result = await authClient.signIn.social({ provider: "google", callbackURL: next, errorCallbackURL: `/entrar${query}` });
    if (result.error) {
      setError("Não foi possível entrar com o Google. Tente de novo.");
      setBusy(null);
    }
  }

  return (
    <>
      <h1 className="text-4xl font-extrabold">{creating ? "Criar conta" : "Entrar"}</h1>
      <p className="mt-2 text-muted">{creating ? "Leva um minuto. Não pedimos cartão." : "Para o seu painel e os seus pedidos."}</p>

      {error && (
        <p role="alert" className="mt-6 rounded-control border border-bad/40 bg-bad/10 px-4 py-3 font-medium text-bad">{error}</p>
      )}

      {googleEnabled && (
        <>
          <Button variant="outline" size="lg" className="mt-6 w-full" onClick={google} loading={busy === "google"} disabled={busy !== null}>
            <svg viewBox="0 0 24 24" aria-hidden className="size-5">
              <path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z" />
              <path fill="#34A853" d="M12 23c3 0 5.4-1 7.3-2.7l-3.6-2.7a6.6 6.6 0 0 1-9.9-3.5H2.2v2.8A11 11 0 0 0 12 23z" />
              <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.2a11 11 0 0 0 0 9.8z" />
              <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.1-3.1A11 11 0 0 0 2.2 7.1l3.6 2.8A6.6 6.6 0 0 1 12 5.4z" />
            </svg>
            Continuar com Google
          </Button>
          <p className="mt-5 flex items-center gap-3 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">ou com e-mail</p>
        </>
      )}

      <form method="post" onSubmit={submit} className={cn("grid gap-4", googleEnabled ? "mt-5" : "mt-6")}>
        {creating && <Field label="Seu nome" name="name" autoComplete="name" required minLength={2} maxLength={80} />}
        <Field label="E-mail" name="email" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} required />
        <div className="grid gap-1.5">
          <label htmlFor={passwordId} className="text-sm font-semibold">Senha</label>
          <div className="relative">
            <input
              id={passwordId}
              name="password"
              type={shown ? "text" : "password"}
              autoComplete={creating ? "new-password" : "current-password"}
              autoCapitalize="none"
              spellCheck={false}
              required
              minLength={creating ? 8 : undefined}
              maxLength={128}
              aria-describedby={creating ? `${passwordId}-note` : undefined}
              className={cn(inputClass, "pr-13")}
            />
            <span className="absolute inset-y-0 right-0.5 flex items-center">
              <Tooltip text={shown ? "Esconder senha" : "Mostrar senha"}>
                <button type="button" aria-label="Mostrar senha" aria-pressed={shown} onClick={() => setShown(!shown)} className="grid size-11 place-items-center rounded-control text-muted hover:text-ink">
                  {shown ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
                </button>
              </Tooltip>
            </span>
          </div>
          {creating && <p id={`${passwordId}-note`} className="text-sm text-muted">Pelo menos 8 caracteres.</p>}
        </div>
        <Button type="submit" size="lg" className="mt-2 w-full" loading={busy === "email"} disabled={!ready || busy !== null}>
          {creating ? "Criar minha conta" : "Entrar"}
        </Button>
      </form>

      <p className="mt-6 text-center">
        {creating ? "Já tem conta? " : "Ainda não tem conta? "}
        <Link href={`${creating ? "/entrar" : "/criar-conta"}${query}`} className="inline-block py-2 font-semibold text-accent underline underline-offset-4">
          {creating ? "Entrar" : "Criar conta"}
        </Link>
      </p>
    </>
  );
}
