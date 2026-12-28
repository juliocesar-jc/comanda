import { redirect } from "next/navigation";
import { Suspense } from "react";
import { currentUser, googleEnabled, safeNext } from "@/server/auth";
import { AuthForm } from "./auth-form";
import { AuthShell } from "./shell";

type Query = Promise<{ [key: string]: string | string[] | undefined }>;
const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

async function Content({ mode, searchParams }: { mode: "entrar" | "criar"; searchParams: Query }) {
  const query = await searchParams;
  const asked = one(query.next);
  const next = safeNext(asked, mode === "criar" ? "/comecar" : "/painel");
  if (await currentUser()) redirect(next);
  return <AuthForm mode={mode} next={next} nextParam={asked && safeNext(asked, "") ? asked : undefined} googleEnabled={googleEnabled} oauthFailed={Boolean(query.error)} />;
}

export function AuthPage(props: { mode: "entrar" | "criar"; searchParams: Query }) {
  return (
    <AuthShell>
      <Suspense fallback={<div aria-busy className="h-96 animate-pulse rounded-card bg-wash" />}>
        <Content {...props} />
      </Suspense>
    </AuthShell>
  );
}
