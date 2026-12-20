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

let pool: Pool | undefined;
let database: ReturnType<typeof drizzle> | undefined;

function getPool() {
  if (!pool) {
    pool = new Pool({
      connectionString: connectionString(),
      max: 5,
      keepAlive: true,
      idleTimeoutMillis: 60_000,
    });

    pool.on("error", (error) => {
      console.error("Postgres pool error:", error.message);
    });
  }

  return pool;
}

function getDb() {
  if (!database) {
    database = drizzle(getPool());
  }
  return database;
}

export const db = new Proxy({} as ReturnType<typeof drizzle>, {
  get(_target, property, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, property, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
