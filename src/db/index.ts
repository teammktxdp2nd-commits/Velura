import { drizzle as drizzlePostgres, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

export type DB = PostgresJsDatabase<typeof schema>;

const g = globalThis as unknown as { __veluraDb?: DB };

/**
 * DATABASE_URL set  → real PostgreSQL (Supabase in production).
 * DATABASE_URL unset → embedded PostgreSQL (PGlite) stored in ./.data/pglite for local use.
 */
function createDb(): DB {
  const url = process.env.DATABASE_URL;
  if (url) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const postgres = require("postgres");
    const client = postgres(url, { prepare: false, max: 5 });
    return drizzlePostgres(client, { schema });
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PGlite } = require("@electric-sql/pglite");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { drizzle: drizzlePglite } = require("drizzle-orm/pglite");
  const dir = process.env.PGLITE_DIR || "./.data/pglite";
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("node:fs").mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  // Same query API as postgres-js; typed as one DB for the whole app.
  return drizzlePglite(client, { schema }) as unknown as DB;
}

export const db: DB = g.__veluraDb ?? (g.__veluraDb = createDb());
export { schema };
