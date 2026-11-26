import { migrate as migratePg } from "drizzle-orm/postgres-js/migrator";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { mkdirSync } from "node:fs";
import { createDb } from "./create";

async function main() {
  if (!process.env.DATABASE_URL) mkdirSync("./.data", { recursive: true });
  const db = createDb();
  const migrationsFolder = "./drizzle";
  if (process.env.DATABASE_URL) await migratePg(db, { migrationsFolder });
  else await migratePglite(db as never, { migrationsFolder });
  console.log("migrations applied");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
