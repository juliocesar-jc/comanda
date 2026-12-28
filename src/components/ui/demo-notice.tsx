import { DEMO_LOGINS, DEMO_PASSWORD } from "@/server/db/demo-access";

/** Shown only on a hosted copy without a real database, where data does not last. */
export function DemoNotice() {
  if (!process.env.VERCEL || process.env.DATABASE_URL) return null;
  return (
    <p className="bg-[#171a3b] px-4 py-2 text-center text-sm text-white print:hidden">
      Demonstração: pedidos não são reais e os dados somem de tempos em tempos. Painel:{" "}
      <span className="font-ticket">{DEMO_LOGINS["brasa-burger"]}</span>, senha <span className="font-ticket">{DEMO_PASSWORD}</span>
    </p>
  );
}
