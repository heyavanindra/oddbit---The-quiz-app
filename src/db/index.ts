import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { databaseUrlSchema } from "@/schema/db/env.schema";

function createDatabase() {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) return null;

  const parsed = databaseUrlSchema.safeParse(connectionString);
  if (!parsed.success) {
    throw new Error("DATABASE_URL must be a PostgreSQL URL with a hostname.");
  }

  const query = neon(parsed.data, { fetchOptions: { cache: "no-store" } });
  return drizzle(query);
}

export const db = createDatabase();
