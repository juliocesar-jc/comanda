import type { Metadata } from "next";
import { AuthPage } from "@/components/conta/auth-page";

export const metadata: Metadata = { title: "Criar conta" };

export default function Page({ searchParams }: PageProps<"/criar-conta">) {
  return <AuthPage mode="criar" searchParams={searchParams} />;
}
