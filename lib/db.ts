import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@/db/schema";
import { explicitSslMode } from "./db-url";

// Reuse one pool across hot reloads in dev and warm serverless invocations.
const g = globalThis as unknown as { pgPool?: Pool };

function createPool() {
  const pool = new Pool({
    connectionString: explicitSslMode(process.env.DATABASE_URL),
    // Serverless: keep the pool tiny; use your provider's pooled URL.
    max: process.env.NODE_ENV === "production" ? 3 : 5,
    // Drop idle connections before the provider does, and never hang a page on a dead one.
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });
  // Without a listener, a connection the provider closes while idle crashes the whole function.
  pool.on("error", (e) => console.warn("[db] idle connection closed:", e.message));
  return pool;
}

const pool = g.pgPool ?? createPool();
if (process.env.NODE_ENV !== "production") g.pgPool = pool;

export const db = drizzle(pool, { schema });
export { schema };
