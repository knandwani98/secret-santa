import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  await connection();
  const result = await db.execute<{ version: string; now: string }>(
    sql`SELECT version() as version, now()::text as now`,
  );
  const row = result.rows[0];
  return Response.json({
    ok: true,
    service: "postgres",
    version: row?.version ?? null,
    now: row?.now ?? null,
  });
}
