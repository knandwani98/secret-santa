import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

config({ path: [".env.local", ".env"], quiet: true });

function connectionString() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }
  return url.replace("sslmode=require", "sslmode=verify-full");
}

export const pool = new Pool({
  connectionString: connectionString(),
  max: 5,
  keepAlive: true,
  idleTimeoutMillis: 60_000,
});

pool.on("error", (error) => {
  console.error("Postgres pool error:", error.message);
});

void pool.query("select 1").catch((error: unknown) => {
  console.error(
    "Postgres warmup failed:",
    error instanceof Error ? error.message : error,
  );
});

export const db = drizzle(pool);
