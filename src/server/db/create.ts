import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { PGlite } from "@electric-sql/pglite";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * Driver is chosen by configuration only — application code never knows which
 * Postgres it talks to. Moving from free hosting to a paid one is a change of
 * DATABASE_URL, nothing else.
 *
 *  - DATABASE_URL unset  -> PGlite (Postgres compiled to WASM) in ./.data/pglite.
 *                           Zero-install local development; not for production.
 *  - DATABASE_URL set    -> postgres.js against any real PostgreSQL 14+.
 */
export function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_PGLITE !== "1") {
      throw new Error("DATABASE_URL is required in production");
    }
    const client = new PGlite(process.env.PGLITE_DIR ?? "./.data/pglite");
    return drizzlePglite(client, { schema }) as unknown as PgDb;
  }
  const client = postgres(url, {
    max: Number(process.env.DB_POOL_MAX ?? 10),
    // Transaction-mode poolers (Neon/Supabase pooler, PgBouncer) don't support prepared statements.
    prepare: process.env.DB_PREPARE === "1",
    idle_timeout: 20,
  });
  return drizzlePg(client, { schema });
}

type PgDb = ReturnType<typeof drizzlePg<typeof schema>>;
export type Db = PgDb;
