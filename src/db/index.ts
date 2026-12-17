import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { databaseUrlSchema } from "@/schema/db/env.schema";

function createDatabase() {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) return null;

  const parsed = databaseUrlSchema.safeParse(connectionString);
  if (!parsed.success) {
    throw new Error("DATABASE_URL must be a PostgreSQL URL with a hostname.");
  }

  const url = new URL(parsed.data);
  url.searchParams.set("sslmode", "verify-full");
  const pool = new Pool({
    connectionString: url.toString(),
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 5000,
    enableChannelBinding: true,
  });
  attachDatabasePool(pool);
  return drizzle(pool);
}

export const db = createDatabase();
