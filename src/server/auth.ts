import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { brand } from "@/config/brand";
import { type Tenant, account, session, tenant, user, verification } from "./db/schema";
import { getDb, hostedDemo } from "./db";

export const googleEnabled = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

function secret() {
  const value = process.env.BETTER_AUTH_SECRET;
  if (value && value.length >= 32) return value;
  // Random per build and shared by every instance of a hosted demo. See next.config.ts.
  if (hostedDemo() && process.env.COMANDA_DEMO_SECRET) return process.env.COMANDA_DEMO_SECRET;
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build")
    throw new Error("BETTER_AUTH_SECRET precisa ter pelo menos 32 caracteres em produção");
  return "somente-desenvolvimento-local-nao-use-em-producao";
}

async function createAuth() {
  return betterAuth({
    appName: brand.name,
    baseURL: brand.url,
    secret: secret(),
    // Preview deployments answer on their own addresses.
    trustedOrigins: [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL].flatMap((host) => (host ? [`https://${host}`] : [])),
    database: drizzleAdapter(await getDb(), {
      provider: "pg",
      schema: { user, session, account, verification },
    }),
    emailAndPassword: { enabled: true, minPasswordLength: 8, maxPasswordLength: 128 },
    socialProviders: googleEnabled
      ? {
          google: {
            clientId: process.env.AUTH_GOOGLE_ID!,
            clientSecret: process.env.AUTH_GOOGLE_SECRET!,
            prompt: "select_account",
          },
        }
      : {},
    user: {
      // input: false keeps the role out of reach of the public sign-up endpoint.
      additionalFields: { role: { type: "string", input: false, defaultValue: "usuario" } },
    },
    // With a real database every request checks it, so signing out or revoking works at once.
    session: { cookieCache: { enabled: hostedDemo(), maxAge: 60 * 60 * 24 } },
    rateLimit: { enabled: process.env.NODE_ENV === "production", storage: "memory" },
    plugins: [nextCookies()],
  });
}

let instance: ReturnType<typeof createAuth> | undefined;
export const getAuth = () => (instance ??= createAuth());

export type SessionUser = { id: string; name: string; email: string; image?: string | null; role: string };

export const currentUser = cache(async (): Promise<SessionUser | null> => {
  const requestHeaders = await headers();
  const auth = await getAuth();
  const result = await auth.api.getSession({ headers: requestHeaders });
  const me = (result?.user as SessionUser | undefined) ?? null;
  // The account may have been created in another instance of the demo.
  if (me && hostedDemo())
    await (await getDb()).insert(user).values({ id: me.id, name: me.name, email: me.email }).onConflictDoNothing();
  return me;
});

export async function requireUser(next: string): Promise<SessionUser> {
  return (await currentUser()) ?? redirect(`/entrar?next=${encodeURIComponent(next)}`);
}

export const currentTenant = cache(async (): Promise<Tenant | null> => {
  const me = await currentUser();
  if (!me) return null;
  const db = await getDb();
  const [row] = await db.select().from(tenant).where(eq(tenant.ownerId, me.id)).limit(1);
  return row ?? null;
});

/** For panel pages: sends visitors to login and accounts without a store to onboarding. */
export async function requireTenant(next = "/painel"): Promise<Tenant> {
  await requireUser(next);
  return (await currentTenant()) ?? redirect("/comecar");
}

export async function requireAdmin(): Promise<SessionUser> {
  const me = await requireUser("/operacao");
  return me.role === "admin" ? me : redirect("/");
}

export type Access = { canSell: boolean; label: string; daysLeft: number | null };

/** Whether a store may take orders, given its subscription. */
export function tenantAccess(t: Pick<Tenant, "status" | "trialEndsAt">, now = new Date()): Access {
  if (t.status === "ativa") return { canSell: true, label: "Assinatura ativa", daysLeft: null };
  if (t.status === "suspensa") return { canSell: false, label: "Assinatura suspensa", daysLeft: null };
  const daysLeft = Math.max(0, Math.ceil((t.trialEndsAt.getTime() - now.getTime()) / 86_400_000));
  return daysLeft > 0
    ? { canSell: true, label: `Teste grátis: ${daysLeft} ${daysLeft === 1 ? "dia" : "dias"}`, daysLeft }
    : { canSell: false, label: "Teste encerrado", daysLeft: 0 };
}

/** Only same-site paths, so ?next= cannot send users to another website. */
export const safeNext = (next: string | undefined, fallback = "/painel") =>
  next && /^\/(?![/\\])/.test(next) && !/[\r\n\t]/.test(next) ? next : fallback;
