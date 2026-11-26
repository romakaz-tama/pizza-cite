import "server-only";
import { createDb, type Db } from "./create";

/**
 * One connection pool per server process, created lazily on first query so
 * that `next build` never needs a database. In dev, Next re-evaluates modules
 * on every edit, so the instance is parked on globalThis to avoid leaking pools.
 */
const g = globalThis as unknown as { __db?: Db };

function instance(): Db {
  return (g.__db ??= createDb());
}

export const db: Db = new Proxy({} as Db, {
  get(_, prop) {
    const real = instance();
    const value = Reflect.get(real, prop, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});
