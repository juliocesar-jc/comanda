import path from "node:path";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;
export * as tables from "./schema";

const globalForDb = globalThis as unknown as { comandaDb?: Promise<Db> };

/**
 * DATABASE_URL set: hosted Postgres through a pool (migrate with npm run db:migrate).
 * Otherwise: embedded Postgres (PGlite), persisted in .data/pg during development
 * and in memory on serverless hosts, where data does not survive a cold start.
 */
async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const [{ drizzle }, { Pool }] = await Promise.all([
      import("drizzle-orm/node-postgres"),
      import("pg"),
    ]);
    return drizzle(new Pool({ connectionString: url, max: 5 }), { schema });
  }
  const [{ drizzle }, { migrate }, { PGlite }] = await Promise.all([
    import("drizzle-orm/pglite"),
    import("drizzle-orm/pglite/migrator"),
    import("@electric-sql/pglite"),
  ]);
  const memory = hostedDemo() || process.env.COMANDA_DB === "memory";
  let client;
  if (memory) client = new PGlite();
  else {
    const { mkdir } = await import("node:fs/promises");
    const dir = path.join(process.cwd(), ".data", "pg");
    await mkdir(dir, { recursive: true });
    client = new PGlite(dir);
  }
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  const { seedDemo } = await import("./seed");
  await seedDemo(db as unknown as Db);
  // Both drivers expose the same query API; the types differ only in the raw result.
  return db as unknown as Db;
}

export function getDb(): Promise<Db> {
  globalForDb.comandaDb ??= connect().catch((error) => {
    globalForDb.comandaDb = undefined;
    throw error;
  });
  return globalForDb.comandaDb;
}

/**
 * A copy on Vercel without a hosted database. API routes and pages run in separate
 * instances there, each with its own seeded memory, so sessions must travel in the cookie.
 */
export const hostedDemo = () => Boolean(process.env.VERCEL) && !process.env.DATABASE_URL;
