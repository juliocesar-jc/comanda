import type { Metadata } from "next";
import { AuthPage } from "@/components/conta/auth-page";

export const metadata: Metadata = { title: "Entrar" };

export default function Page({ searchParams }: PageProps<"/entrar">) {
  return <AuthPage mode="entrar" searchParams={searchParams} />;
}
